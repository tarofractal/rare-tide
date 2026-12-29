import {fixture} from './fixture.mjs'
import worker from '../worker/index.js'
import assert from 'node:assert/strict'
const DB=fixture()
async function req(op,fields){
 let r=await worker.fetch(new Request('http://localhost/api/game',{method:'POST',body:JSON.stringify({op,...fields}),headers:{'content-type':'application/json'}}),{DB})
 return r.json()
}
const page=await (await worker.fetch(new Request('http://localhost/'),{DB})).text()
const {pack,evaluateAnswer,day,questions}=Function(page.slice(page.indexOf('// Weights describe'),page.indexOf('const $=s'))+';return {pack:QUESTION_PACKS.flat(),evaluateAnswer,day:dailyDate(),questions:expedition().questions}')()
const keys=Array.from({length:5},()=>crypto.randomUUID()),key=keys[0]
const {code}=await req('create',{key})
const at=(i,op,data={})=>req(op,{code,key:keys[i],...data})
await Promise.all([1,2,3].map(n=>at(n,'join',{name:'<Hi>'})))
assert.ok((await at(4,'join')).error)
let r=await at(0,'begin')
assert.equal(r.players.length,4)
assert.ok(!JSON.stringify(r).includes(key))
assert.equal((await at(1,'move',{seq:r.seq,value:'a'})).turn,0)
const a=pack[r.topic].answers[0]
r=await at(0,'move',{seq:r.seq,value:a.name})
assert.equal(r.turn,1)
r=await at(1,'move',{seq:r.seq,value:a.aliases[0]||a.name})
assert.match(r.error,/もう/)
const expired=JSON.parse(DB.raw.prepare('select body from rooms').get().body)
expired.until=Date.now()-1000
DB.raw.prepare('update rooms set body=?').run(JSON.stringify(expired))
const race=await Promise.all([at(1,'poll'),at(0,'poll')])
r=race[0];assert.equal(r.players[1].hp,expired.players[1].hp-15)
assert.equal(race[1].seq,r.seq)
for(let j=0;j<180&&r.phase==='play';j++){
 const q=pack[r.topic],word=q.answers.filter(a=>!r.used.includes(a.name)).at(-1).name
 const gain=evaluateAnswer(q,word).gain
 const prev=r
 r=await at(r.turn,'move',{seq:r.seq,value:word})
 assert.equal(r.seq,prev.seq+1)
 assert.equal(r.event.level,[0,50,100,200,350,500].indexOf(gain))
 for(let i=0;i<4;i++)assert.equal(r.players[i].hp,Math.max(0,prev.players[i].hp-(i===prev.turn?0:[0,0,3,6,10,15][r.event.level])))
}
assert.equal(r.phase,'end')
assert.equal(r.players.filter(p=>p.hp>0).length,1)
const record={day,id:crypto.randomUUID(),list:questions.map(q=>q.answers.at(-1).name)}
await req('score',record)
await req('score',record)
const stats=await req('score',{day,id:crypto.randomUUID(),list:Array(8).fill(null)})
assert.equal(stats.points.length,2)
assert.equal(stats.points[1].n,1)
console.log('4-player room, join limit, duplicate, timeout race, all HP, win and daily ranking passed')
