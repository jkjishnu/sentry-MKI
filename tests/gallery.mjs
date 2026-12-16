// Execute the actual live lab handler. Only the DOM surface is simulated.
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolveObjectURL} from 'node:buffer'
const html=readFileSync('live/mkii.html','utf8')
const handler=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(match=>match[1]).find(code=>code.includes('gallery-files'))
assert(handler)
function element(tag){
  return {tag,children:[],replaceChildren(){this.children=[]},
    append(...nodes){this.children.push(...nodes)},
    addEventListener(type,fn){this[type]=fn}}
}
const ids=['gallery-files','gallery-preview','gallery-status','gallery-clear']
const nodes=Object.fromEntries(ids.map(id=>[id,element(id)]))
const [input,grid,status,clear]=ids.map(id=>nodes[id])
vm.runInNewContext(handler,{document:{getElementById:id=>nodes[id],createElement:element},URL})
const previews=()=>grid.children.map(fig=>fig.children[0].src)
const load=files=>{input.files=files;input.change()}
const photos=['a','b'].map(name=>new File([readFileSync('live/'+name+'.jpg')],name+'.jpg',{type:'image/jpeg'}))
load(photos)
const initial=previews()
assert.equal(initial.length,2)
for(const [index,url] of initial.entries()){
  assert.equal(resolveObjectURL(url).size,photos[index].size)
  assert.equal(grid.children[index].children[1].textContent,'Image '+(index+1))
}
load([new File(['x'],'fake.jpg',{type:'text/plain'}),{type:'image/jpeg',size:10000001}])
assert.equal(previews().length,0)
assert.match(status.textContent,/Choose JPEG/)
for(const url of initial)assert.equal(resolveObjectURL(url),undefined)
load([...photos,...photos,...photos,...photos])
const selected=previews()
assert.equal(selected.length,6)
assert.equal(new Set(selected).size,6)
clear.onclick()
assert.equal(previews().length,0)
assert.equal(input.value,'')
assert.equal(status.textContent,'No images selected.')
for(const url of selected)assert.equal(resolveObjectURL(url),undefined)
console.log('Gallery passed: two JPEGs, labels, type and size filter, six-item limit, replacement, cleanup')
