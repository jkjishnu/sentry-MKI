import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
let clock=5000,settings,tick,media=[],response,timeout,requests=[]
const input={value:'',addEventListener(){}}
const elements={'#composer':{contentDocument:{open(){},write(){},close(){},querySelector(){return input}}}}
function element(){
  return {style:{},dataset:{},children:[],setAttribute(){},addEventListener(){},
    replaceChildren(...a){this.children=a},append(el){this.children.push(el)},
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
assert.equal(state(),'Analysis unavailable')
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
assert.match(state(),/Next check in 36s/)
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
