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
await fixture('known-real-flower.webm','https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm');
await upload('a.jpg');const synthetic=await scan('existing AI fox control');
await upload('known-real-test.jpg');const historical=await scan('historical photograph');
await upload('known-real-astronaut.png');const astronaut=await scan('NASA astronaut photograph');
await upload('a.jpg');const repeat=await scan('repeated AI fox');
assert.ok(Math.abs(repeat-synthetic)<.001,'Repeated score differs');
await upload('known-real-flower.webm');await page.locator('#mode').selectOption('five');await scan('five video frames');
assert.equal((statuses.at(-1).details.match(/Frame \d/g)||[]).length,5);
console.log('CONTROL SCORES',JSON.stringify({synthetic,historical,astronaut,repeat}));
assert.ok(synthetic>=.9&&historical<=.2&&astronaut<=.2,'Labeled controls did not separate');
// Test actual scrolling, closed watchdog panel, and proactive alerts.
fs.writeFileSync(path.join(root,'live','watchdog-test.html'),'<html><body style="margin:0"><section style="height:1100px"><img src="a.jpg" width="640" height="426"></section><section style="height:1100px"><img src="b.jpg" width="512" height="600"></section><section style="height:1100px"><video src="known-real-flower.webm" width="640" height="360" muted loop playsinline></video></section><script src="../downloads/SentryLocal.user.js"></script></body></html>');
const dog=await browser.newPage({viewport:{width:1100,height:760}});
await dog.addInitScript(()=>{const original=Element.prototype.attachShadow;Element.prototype.attachShadow=function(opts){return original.call(this,{...opts,mode:'open'})}});
dog.on('dialog',d=>d.accept());dog.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('WATCHDOG CONSOLE',m.text())});dog.on('pageerror',e=>console.log('WATCHDOG PAGE ERROR',e.message));dog.on('request',r=>requests.push({method:r.method(),url:r.url()}));
await dog.goto('http://127.0.0.1:'+server.address().port+'/live/watchdog-test.html');
await dog.bringToFront();
await dog.locator('#sentry-mk-ii #launch').click();
await dog.getByRole('button',{name:/Enable vision AI/i}).click();
await dog.locator('#sentry-mk-ii #close').click();
async function waitDog(pattern,label){
 try{await dog.waitForFunction(p=>new RegExp(p).test(document.querySelector('#sentry-mk-ii')?.shadowRoot?.querySelector('#status')?.textContent||''),pattern,{timeout:45000});}catch(e){console.log('WATCHDOG DIAGNOSTIC',await dog.evaluate(()=>{const r=document.querySelector('#sentry-mk-ii')?.shadowRoot;return {hidden:document.hidden,status:r?.querySelector('#status')?.textContent,log:r?.querySelector('#log')?.textContent}}));throw e}
 console.log('WATCHDOG '+label,await dog.locator('#sentry-mk-ii #log').textContent());
}
await waitDog('High detector signal','automatic AI image');
assert.equal(await dog.locator('#sentry-mk-ii #badge').evaluate(e=>e.hidden),false);
await dog.evaluate(()=>window.scrollTo(0,1100));
await waitDog('Low AI signal','automatic real image after scroll');
await dog.evaluate(async()=>{window.scrollTo(0,2200);await document.querySelector('video').play()});
await waitDog('Low AI signal|Inconclusive|High detector signal','automatic video frame after scroll');
assert.match(await dog.locator('#sentry-mk-ii #sample').textContent(),/Frame checked at/);
await dog.close();
const forbidden=requests.filter(r=>r.method==='POST'||/supabase\.co|api\.groq\.com|sightengine\.com|generativelanguage\.googleapis\.com/.test(r.url));assert.deepEqual(forbidden,[]);console.log('PASS: repeated real neural inference, labeled control separation, five video frames and watchdog, no cloud inference requests. Control checks are not an accuracy benchmark.');}finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
