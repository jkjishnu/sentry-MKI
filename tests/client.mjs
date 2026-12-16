import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
let clock=5000,settings,tick,media=[],response,timeout,requests=[]
const input={value:'',addEventListener(){}}
const elements={'#composer':{contentDocument:{open(){},write(){},close(){},querySelector(){return input}}}}
function element(){
  return {style:{},dataset:{},children:[],setAttribute(){},addEventListener(){},
    replaceChildren(...a){this.children=a},append(...els){this.children.push(...els)},
    before(el){settings=el},attachShadow(){return root},closest(){return null},
    getBoundingClientRect(){return {width:400,height:300,left:0,top:0,right:400,bottom:300}},
    getContext(){return {drawImage(){}}},toDataURL(){return 'data:image/jpeg;base64,test'}}
}
const root={querySelector(s){return elements[s]??=element()},querySelectorAll(){return []}}
const doc={documentElement:element(),createElement:element,querySelector(){return null},
  querySelectorAll:s=>s==='video,img'?media:[],addEventListener(){}}
const env={document:doc,window:element(),innerWidth:1024,innerHeight:768,
  location:{href:'https://example.org'},setInterval:f=>tick=f,Date:{now:()=>clock},
  getComputedStyle:()=>({visibility:'visible',opacity:'1'}),Option:class{},confirm:()=>true,
  AbortController,clearTimeout(){},setTimeout(f,ms){if(ms===18000)timeout=f},
  fetch:async(_,o)=>{requests.push(JSON.parse(o.body));return response(o)}}
const photo={...element(),tagName:'IMG',complete:true,naturalWidth:400,naturalHeight:300,src:'one'}
media=[photo]
await vm.runInNewContext(readFileSync('downloads/Sentry200.user.js','utf8'),env)
const flush=()=>new Promise(resolve=>setImmediate(resolve))
const step=async(ms=22001)=>{clock+=ms;tick();await flush()}
const state=()=>elements['#status'].textContent
const ok=()=>Response.json({verdict:'Low AI signal',explanation:'Mock sample'})
response=ok
await step()
assert.equal(requests.length,0)
settings.onclick({isTrusted:true})
await step()
assert.equal(state(),'Low AI signal')
await step()
assert.equal(requests.length,1)
let finish
response=()=>new Promise(r=>finish=r)
photo.src='two'
tick()
await step()
photo.src='three'
tick()
finish(ok())
await flush()
assert.match(state(),/Next check/)
response=()=>Response.json({retryAfter:4},{status:429})
await step()
assert.equal(state(),'Cloud check paused')
assert(elements['#retry'].disabled)
await step()
assert.equal(requests.length,3)
const clip={...element(),tagName:'VIDEO',videoWidth:640,videoHeight:480,currentTime:12,src:'movie',readyState:4}
media=[clip]
tick()
await step()
assert.match(state(),/paused/)
response=o=>new Promise((_,reject)=>o.signal.addEventListener('abort',reject))
elements['#retry'].onclick({isTrusted:true})
timeout()
await flush()
assert.equal(state(),'Analysis unavailable')
assert.equal(requests.at(-1).frames[0].time,12)
clip.mediaKeys={}
elements['#retry'].onclick({isTrusted:true})
assert.match(state(),/Protected/)
settings.onclick({isTrusted:true})
tick()
assert.match(state(),/off/)
assert.equal(requests.length,4)
console.log('Client mocks passed: consent, deduplication, stale switch, 429, automatic cap, video frame, timeout, DRM, disable')

// A follow-up and an image check fill the same rolling window.
await step(65000)
photo.src='first'
media=[photo]
response=ok
settings.onclick({isTrusted:true})
await step(2000)
assert.equal(requests.length,5)
function ask(q){
  input.value=q
  elements.form.onsubmit({preventDefault(){}})
}
ask('Could this be staged?')
await flush()
assert.equal(requests.length,6)
assert.equal(requests.at(-1).mode,'chat')
assert.equal(requests.at(-1).history[0].text,'Mock sample')
assert.deepEqual(requests.at(-1).frames,requests.at(-2).frames)
ask('What else could explain it?')
assert.equal(input.value,'What else could explain it?')
assert.equal(requests.length,6)
photo.src='second'
tick()
await step(25000)
assert.equal(state(),'Cloud check paused')
assert.match(elements['#retry'].textContent,/36s/)
assert.equal(requests.length,6)
await step(36001)
assert.equal(requests.length,7)
assert.equal(requests.at(-1).mode,'photo')
assert.equal(requests.at(-1).history.length,0)
assert.equal(state(),'Low AI signal')
// Identical URL on a new player must not carry the prior assessment.
await step(65000)
media=[{...clip,mediaKeys:null,paused:true}]
tick()
elements['#retry'].onclick({isTrusted:true})
await flush()
assert.equal(state(),'Low AI signal')
media=[{...media[0]}]
tick()
assert.match(state(),/Play video/)
assert.equal(requests.length,8)
console.log('Chat context, rolling window, held question, automatic resume and replacement player passed')
// A cut within one clip should leave the original sample clearly identified.
await step(65000)
media[0].currentTime=1.6
response=()=>Response.json({verdict:'Inconclusive',explanation:'Detector score 45%. The signal is mixed.'})
elements['#retry'].onclick({isTrusted:true})
await flush()
const sample=elements['#sample']
assert.equal(sample.hidden,false)
assert.equal(sample.children[0].src,'data:image/jpeg;base64,'+requests.at(-1).frames[0].image)
assert.match(sample.children[1].textContent,/1\.6 s/)
assert.match(elements['#log'].children[0].textContent,/frame alone/)
media[0].currentTime=14
await step(65000)
assert.equal(requests.length,9)
assert.match(sample.children[1].textContent,/1\.6 s/)
assert.equal(elements['#retry'].textContent,'Check current frame')
elements['#retry'].onclick({isTrusted:true})
await flush()
assert.match(sample.children[1].textContent,/14\.0 s/)
assert.equal(requests.length,10)
settings.onclick({isTrusted:true})
assert.equal(sample.hidden,true)
assert.equal(sample.children.length,0)
console.log('Frame thumbnail, timestamp across cuts, manual refresh and privacy cleanup passed')
// Disclosures must follow the visible post, independent of cloud availability.
await step(65000)
const post={}, other={}
let labelOwner=post
const badge={...element(),getAttribute(){return null},textContent:'AI content · Original audio',closest:()=>labelOwner}
let labels=[badge]
doc.querySelectorAll=s=>s==='video,img'?media:labels
media=[{...clip,mediaKeys:null,paused:true,closest:()=>post}]
const retry=()=>elements['#retry'].onclick({isTrusted:true})
const report=()=>elements['#log'].children.map(e=>e.textContent).join(' ')
const headline=()=>elements['#launchText'].textContent
response=()=>Response.json({retryAfter:23},{status:429})
settings.onclick({isTrusted:true})
retry()
await flush()
assert.equal(headline(),'AI content disclosed')
assert.match(report(),/shared limit/)
assert.doesNotMatch(report(),/23s/)
await step(6000)
assert.match(elements['#retry'].textContent,/17s/)
assert.doesNotMatch(report(),/17s|23s/)
await step(18000)
assert.equal(state(),'AI content disclosed')
assert.equal(elements['#retry'].disabled,false)
const scored=(verdict,score)=>()=>Response.json({verdict,explanation:verdict+'\nMock scene.\nDetector score.',sightengine:[{score}]})
response=scored('Low AI signal',.01)
retry()
await flush()
assert.equal(state(),'AI content disclosed')
assert.match(report(),/1%/)
assert.doesNotMatch(report(),/Low AI signal/)
response=ok
ask('What about this label?')
await flush()
assert.match(requests.at(-1).history[0].text,/disclosure/)
assert.doesNotMatch(JSON.stringify(requests.at(-1).history),/Original audio/)
labelOwner=other
await step(2000)
assert.equal(state(),'Low AI signal')
labelOwner=post
badge.textContent='AI info'
await step(2000)
assert.equal(state(),'Low AI signal')
badge.textContent='AI content'
await step(2000)
assert.equal(state(),'AI content disclosed')
labels=[]
await step(65000)
response=scored('High detector signal · unconfirmed',.99)
retry()
await flush()
assert.equal(state(),'High detector signal · unconfirmed')
assert.match(report(),/99%/)
assert.match(report(),/90% warning threshold/)
assert.match(report(),/false alarm/)
labels=[badge]
await step(2000)
assert.equal(state(),'AI content disclosed')
assert.match(report(),/99%/)
labels=[]
await step(2000)
assert.equal(state(),'High detector signal · unconfirmed')
badge.closest=()=>null
media[0].closest=()=>null
labels=[badge]
await step(2000)
assert.equal(state(),'AI content disclosed')
badge.getBoundingClientRect=()=>({width:80,height:20,left:450,right:530,top:80,bottom:100})
await step(2000)
assert.equal(state(),'High detector signal · unconfirmed')
console.log('Disclosure, cooldown, 1% conflict, 99% warning, scoped overlay, unrelated post and chat passed')
