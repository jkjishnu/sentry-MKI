import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
let serve,score,visual,gate,allow,calls,groq
globalThis.Deno={serve:fn=>serve=fn,env:{get:()=> 'stub'}}
await import('../supabase/functions/sentry-vision-mkii/index.ts')
const image=readFileSync('live/a.jpg').toString('base64')
const base={mode:'photo',frames:[{image,time:0}],question:'Why?'}
const clean={evidence:'none',observation:'Mock conventional edit.',check:'Compare sources.'}
globalThis.fetch=async(url,o)=>{
  calls.push(url)
  if(url.endsWith('mkii_gate')) return Response.json(gate)
  if(url.endsWith('sightengine_reserve'))return Response.json(allow)
  if(url.includes('api.sightengine')){
    assert.equal(o.body.get('models'),'genai')
    if(score==='timeout')throw Error()
    return Response.json({status:'success',type:{ai_generated:score}})
  }
  groq=JSON.parse(o.body)
  if(visual===429)return new Response('',{status:429,headers:{'retry-after':'80'}})
  if(visual==='timeout')throw Error()
  return Response.json({choices:[{message:{content:JSON.stringify(visual)}}]})
}
let checks=0
async function test(s,v,status,expected,b=base,reserved=true,delay=0){
  calls=[]; score=s; visual=v; allow=reserved; gate=delay
  const r=await serve(new Request('https://test',{method:'POST',body:JSON.stringify(b)}))
  const a=await r.json()
  assert.equal(r.status,status)
  assert.equal(a.verdict,expected)
  if(expected){
    assert(a.explanation.startsWith(expected+'\n'))
    assert(a.explanation.includes('Try this'))
    assert.equal(a.alert,expected==='Likely AI-generated')
  }
  checks++
  return a
}
for(const evidence of ['mark','artifact'])await test(.95,{...clean,evidence},200,'Likely AI-generated')
for(const observation of ['CGI','ordinary movie cut','filter','compression'])await test(.97,{...clean,observation},200,'High detector signal · unconfirmed')
await test(.1,clean,200,'Low AI signal')
await test(.1,{...clean,evidence:'artifact'},200,'Inconclusive')
await test(.45,clean,200,'Inconclusive')
await test(2,clean,200,'Inconclusive')
await test('timeout',clean,200,'Inconclusive')
await test(.99,'timeout',200,'High detector signal · unconfirmed')
await test('timeout','timeout',503)
await test(.1,clean,200,'Inconclusive',base,false)
assert(!calls.some(x=>x.includes('api.sightengine')))
assert.equal((await test(.99,429,200,'High detector signal · unconfirmed')).retryAfter,80)
await test(null,429,429)
await test(.9,clean,429,undefined,base,true,5)
assert.equal(calls.length,1)
for(const frames of [[],[{image:'x',time:0}],Array(5).fill(base.frames[0])]){
  await test(null,null,400,undefined,{...base,frames})
  assert.equal(calls.length,0)
}
await test(null,{explanation:'Mock reply'},200,undefined,{...base,mode:'chat',history:[{text:'Prior observation'}]})
assert.equal(calls.length,2)
assert(groq.messages[1].content[1].image_url.url.endsWith(image))
assert(groq.messages[1].content[0].text.includes('Prior observation'))
assert((await test(.2,clean,200,'Low AI signal',{...base,mode:'scan'})).explanation.includes('Still at 0.0'))
const risk=await test(.01,{...clean,observation:"A name tag reading a guessed name.",check:"Search for someone named Example."},200,'Low AI signal')
assert(!risk.explanation.includes("Example"))
assert(risk.explanation.includes("misread"))
const crop=await test(.99,{...clean,evidence:"artifact",observation:"A composite of multiple cropped views."},200,'High detector signal · unconfirmed')
assert(!crop.explanation.includes('composite'))
console.log(checks,'mock edge cases passed')
