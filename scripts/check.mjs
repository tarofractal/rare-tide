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
let now=r.now
const realNow=Date.now
Date.now=()=>now
assert.equal(r.startAt-r.intro,2350)
assert.equal(r.size,15)
assert.ok(r.players.every(p=>p.hp===100))
const a=pack[r.topic].answers[0]
assert.match((await at(0,'move',{seq:r.seq,value:a.name})).error,/出題中/)
now=r.startAt+14000
const draft={seq:r.seq,id:2,value:'かんじ'}
assert.equal((await at(1,'typing',draft)).ok,false)
assert.equal((await at(0,'typing',draft)).ok,true)
assert.equal((await at(0,'typing',{...draft,id:1,value:'か'})).ok,false)
assert.equal((await at(3,'poll')).draft,draft.value)
r=await at(0,'move',{seq:r.seq,value:a.name})
assert.equal(r.turn,1)
assert.equal(r.draft,'')
assert.equal((await at(0,'typing',{...draft,id:3})).ok,false)
assert.equal(r.until-r.startAt,15000)
assert.equal(r.startAt-now,1250)
assert.equal(r.players[1].hp,100)
assert.ok(r.size>15)
assert.equal(r.size,15+[0,4,6,9,12,16][r.event.level])
now=r.startAt+500
assert.match((await at(1,'move',{seq:r.seq,value:a.aliases[0]||a.name})).error,/もう/)
assert.ok((await at(1,'typing',{seq:r.seq,id:1,value:'途中'})).ok)
now=r.until
const expired=r
const race=await Promise.all([at(1,'poll'),at(0,'poll')])
r=race[0]
assert.equal(race[1].seq,r.seq)
assert.equal(r.players[1].hp,100-(expired.size<20?1:expired.size<30?2:3))
assert.equal(r.draft,'')
assert.ok(r.players[1].rest)
assert.equal(r.size,15)
assert.equal(r.round,2)
assert.equal(r.startAt-now,3600)
assert.equal(r.until-r.startAt,15000)
assert.equal(r.turn,2)
for(let j=0;j<830&&r.phase==='play';j++){
 const q=pack[r.topic],prev=r
 const answer=q.answers.find(a=>!r.used.includes(a.name))
 const expected=[20,30,45,65].filter(k=>prev.size>=k).length+1
 const pass=j>2&&(j>50||j%3!==1)
 now=r.startAt+5000
 r=await at(r.turn,'move',{seq:r.seq,pass,value:answer.name})
 assert.equal(r.seq,prev.seq+1)
 assert.equal(r.event.level,pass?0:[0,50,100,200,350,500].indexOf(evaluateAnswer(q,answer.name).gain))
 if(j===2){assert.equal(r.turn,2);assert.deepEqual(r.event.skipped,[1])}
 for(let i=0;i<4;i++){
  const hp=prev.players[i].hp
  assert.equal(r.players[i].hp,i!==prev.turn?hp:pass?Math.max(0,hp-expected):hp+r.event.healed)
 }
 if(r.phase==='play')assert.equal(r.until-r.startAt,15000)
}
assert.equal(r.phase,'end')
assert.equal(r.players.filter(p=>p.hp>0).length,1)
Date.now=realNow
const record={day,id:crypto.randomUUID(),list:questions.map(q=>q.answers.at(-1).name)}
await req('score',record)
await req('score',record)
const stats=await req('score',{day,id:crypto.randomUUID(),list:Array(8).fill(null)})
assert.equal(stats.points.length,2)
assert.equal(stats.points[1].n,1)
console.log('4-player room, join limit, duplicate, timeout race, all HP, win and daily ranking passed')

// Deterministic two-player checks using the same action code as the worker.
const {player,roomOf,beginRound,playMove}=Function(page.slice(page.indexOf('// Weights describe'),page.indexOf('const $=s'))+
 page.slice(page.indexOf('// Shared, deterministic'),page.indexOf('// Tiny hand-painted'))+';return {player,roomOf,beginRound,playMove}')()
const duel=roomOf(player('a',{}))
duel.players.push(player('b',{}))
beginRound(duel,0)
function move(answer){
 duel.topic=0;duel.used=[]
 assert.equal(playMove(duel,answer,duel.startAt+150),undefined)
}
move('和歌山');assert.equal(duel.players[0].hp,101)
move('山口');assert.equal(duel.players[1].charge,1)
move('山形');move('岡山');assert.equal(duel.players[1].hp,101)
duel.players[0].hp=199
move('和歌山');assert.equal(duel.players[0].hp,200)
const prevRound=duel.round
duel.topic=0;duel.used=pack[0].answers.slice(1).map(a=>a.name)
playMove(duel,pack[0].answers[0].name,duel.startAt)
assert.equal(duel.round,prevRound+1);assert.ok(duel.size>15)
for(let i=0;i<8;i++)move('和歌山')
assert.equal(duel.size,100)
move(null);move(null)
assert.ok(duel.players.every(p=>!p.rest))
console.log('Shared draft ordering, timer reset, bubble transfer, carry-over, HP cap and passes passed')

// Exercise both ways to burst, including boundaries and already-grown rooms.
for(const [size,damage] of [[15,1],[19,1],[20,2],[29,2],[30,3],[44,3],[45,4],[64,4],[65,5],[100,5]]){
 for(const timeout of [false,true]){
  beginRound(duel,0)
  duel.size=size
  playMove(duel,timeout?'山口':null,timeout?duel.until:duel.startAt)
  assert.equal(duel.event.loss,damage)
  assert.equal(duel.players[0].hp,100-damage)
  assert.equal(duel.players[1].hp,100)
  assert.equal(duel.size,15)
 }
}
beginRound(duel,0)
duel.size=100;duel.players[0].hp=2
move(null)
assert.equal(duel.event.loss,2)
assert.equal(duel.phase,'end')
console.log('Damage bands, timeouts, passes, remaining HP, and KO passed')
