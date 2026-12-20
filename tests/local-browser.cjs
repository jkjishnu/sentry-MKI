const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404).end();return}const ext=path.extname(p);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.webm':'video/webm'})[ext]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
(async()=>{let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));browser=await chromium.launch({headless:true});const page=await browser.newPage();page.on('pageerror',e=>console.log('PAGE ERROR:',e.message));page.on('requestfailed',r=>console.log('REQUEST FAILED:',r.url(),r.failure()?.errorText));page.on('response',r=>{if(r.status()>=400)console.log('HTTP ERROR:',r.status(),r.url())});const requests=[];page.on('request',r=>requests.push({method:r.method(),url:r.url()}));await page.goto('http://127.0.0.1:'+server.address().port+'/live/local.html');const statuses=[];
async function scan(label){
  await page.locator('#scan').click();
  await page.waitForFunction(()=>!document.querySelector('#scan').disabled,{},{timeout:240000});
  const status=await page.locator('#status').innerText(),result=await page.locator('#result').innerText(),details=await page.locator('#details').innerText();
  console.log(label,JSON.stringify({status,result,details}));
  assert.match(status,/Complete/);assert.match(details,/\d+\.\d+%/);
  const score=Number(details.match(/(\d+\.\d+)%/)[1])/100;
  statuses.push({label,result,score,details});return score;
}
async function upload(name){await page.locator('#file').setInputFiles(path.join(root,'live',name));await page.waitForFunction(()=>!document.querySelector('#scan').disabled).catch(async e=>{console.log('Upload failed:',name,await page.locator('#status').innerText());throw e});}
async function fixture(name,url){const response=await fetch(url);assert.ok(response.ok,'Cannot fetch fixture '+name);fs.writeFileSync(path.join(root,'live',name),Buffer.from(await response.arrayBuffer()));}
await fixture('known-real-test.jpg','https://raw.githubusercontent.com/matplotlib/matplotlib/main/lib/matplotlib/mpl-data/sample_data/grace_hopper.jpg');
await fixture('known-real-astronaut.png','https://raw.githubusercontent.com/scikit-image/scikit-image/main/src/skimage/data/astronaut.png').catch(()=>fixture('known-real-astronaut.png','https://raw.githubusercontent.com/scikit-image/scikit-image/v0.25.2/skimage/data/astronaut.png'));
await fixture('known-real-flower.mp4','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4');
await upload('a.jpg');const synthetic=await scan('existing AI fox control');
await upload('known-real-test.jpg');const historical=await scan('historical photograph');
await upload('known-real-astronaut.png');const astronaut=await scan('NASA astronaut photograph');
await upload('a.jpg');const repeat=await scan('repeated AI fox');
assert.ok(Math.abs(repeat-synthetic)<.001,'Repeated score differs');
const probe=await page.evaluate(async()=>{
  const ort=await import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/ort.min.mjs');ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
  const files=['a.jpg','known-real-test.jpg','known-real-astronaut.png'];
  const results=[];
  for(const spec of [
    {name:'OpenFake fine-tune',url:'https://huggingface.co/s-gehring/detectra-openfake/resolve/main/model.onnx',mean:[.485,.456,.406],std:[.229,.224,.225],scale:.552,bias:.1933},
    {name:'GPTTrace fine-tune',url:'https://huggingface.co/nakas/gpttrace-cf-vit-ft-v1/resolve/main/onnx/model_int8.onnx',mean:[.4815,.4578,.4082],std:[.2686,.2613,.2758],scale:1,bias:0}
  ]){
    let ses;try{ses=await ort.InferenceSession.create(spec.url,{executionProviders:['wasm']});const cases=[];
      for(const file of files){const im=new Image();im.src=new URL(file,location.href).href;await im.decode();const size=384,c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d'),crop=size*Math.min(im.width,im.height)/440;ctx.drawImage(im,(im.width-crop)/2,(im.height-crop)/2,crop,crop,0,0,size,size);const rgba=ctx.getImageData(0,0,size,size).data,plane=size*size,input=new Float32Array(3*plane);for(let i=0;i<plane;i++)for(let k=0;k<3;k++)input[k*plane+i]=(rgba[4*i+k]/255-spec.mean[k])/spec.std[k];const out=await ses.run({[ses.inputNames[0]]:new ort.Tensor('float32',input,[1,3,size,size])});const logit=Number(out[ses.outputNames[0]].data[0]);cases.push({file,logit,score:1/(1+Math.exp(-(spec.scale*logit+spec.bias)))})}results.push({model:spec.name,cases});
    }catch(e){results.push({model:spec.name,error:String(e)})}finally{await ses?.release();}
  }
  const lib=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');lib.env.allowLocalModels=false;lib.env.backends.onnx.wasm.numThreads=1;
  for(const model of ['onnx-community/ai-image-detect-distilled-ONNX','onnx-community/ai-source-detector-ONNX']){
    let det;try{det=await lib.pipeline('image-classification',model,{device:'wasm',dtype:'q8'});const cases=[];for(const file of files)cases.push({file,output:await det(new URL(file,location.href).href,{topk:5})});results.push({model,cases})}catch(e){results.push({model,error:String(e)})}finally{await det?.dispose()}
  }
  return results;
});console.log('NEW CANDIDATES',JSON.stringify(probe));
require('node:child_process').execFileSync('ffmpeg',['-y','-i',path.join(root,'live','known-real-flower.mp4'),'-c:v','libvpx-vp9','-an',path.join(root,'live','known-real-flower.webm')],{stdio:'ignore'});
await upload('known-real-flower.webm');await page.locator('#mode').selectOption('five');await scan('five video frames');
assert.equal((statuses.at(-1).details.match(/Frame \d/g)||[]).length,5);
console.log('CONTROL SCORES',JSON.stringify({synthetic,historical,astronaut,repeat}));
if(!(synthetic>=.65&&historical<.65&&astronaut<.65))console.log('DETECTOR QUALITY GATE FAILED: research scores only');
const forbidden=requests.filter(r=>r.method==='POST'||/supabase\.co|api\.groq\.com|sightengine\.com|generativelanguage\.googleapis\.com/.test(r.url));assert.deepEqual(forbidden,[]);console.log('PASS: repeated real neural inference, no cloud inference requests. Control checks are not an accuracy benchmark.');}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
