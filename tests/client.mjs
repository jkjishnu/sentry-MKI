import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
let clock=5000,settings,tick,media=[],response,timeout,requests=[]
const elements={}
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
