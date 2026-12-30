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
r=race[0];assert.equal(r.players[1].hp,expired.players[1].hp)
assert.equal(race[1].seq,r.seq)
assert.ok(r.players[1].rest)
assert.equal(r.turn,2)
let skips=0
for(let j=0;j<180&&r.phase==='play';j++){
 const q=pack[r.topic],word=q.answers.filter(a=>!r.used.includes(a.name)).at(-1).name
 const gain=evaluateAnswer(q,word).gain
 const prev=r
 r=await at(r.turn,'move',{seq:r.seq,value:word})
 assert.equal(r.seq,prev.seq+1)
 assert.equal(r.event.level,[0,50,100,200,350,500].indexOf(gain))
 const streak=r.event.level>=3?prev.players[prev.turn].charge+1:0
 assert.equal(r.players[prev.turn].charge,streak%3)
 for(let i=0;i<4;i++){
  const hp=prev.players[i].hp
  assert.equal(r.players[i].hp,i===prev.turn?Math.min(200,hp+(streak===3?15:0)):Math.max(0,hp-[0,0,3,6,10,15][r.event.level]))
 }
 skips+=r.event.skipped.length
 if(j===2){assert.equal(r.turn,2);assert.equal(r.players[1].rest,false)}

}
assert.equal(skips,1)
assert.equal(r.phase,'end')
assert.equal(r.players.filter(p=>p.hp>0).length,1)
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
 assert.equal(playMove(duel,answer,100),undefined)
}
move(null);assert.equal(duel.turn,1)
move('山口');assert.equal(duel.turn,1);assert.deepEqual(duel.event.skipped,[0])
move('岡山');assert.equal(duel.turn,0)
move('山口');move('和歌山')
assert.equal(duel.event.healed,6)
assert.equal(duel.players[1].hp,200)
assert.equal(duel.players[1].charge,0)
move('山形');assert.equal(duel.players[0].charge,0)
move(null);move(null)
assert.equal(duel.turn,1);assert.ok(!duel.players[1].rest&&!duel.players[0].rest)
move('山梨');assert.equal(duel.turn,0);move('山梨')
duel.players[1].hp=100
for(let j=0;j<3;j++){move('山口');if(j!==2)move('山梨')}
assert.equal(duel.event.healed,15)
assert.equal(duel.players[1].hp,115)
console.log('Rest, repeated passes, rarity streak, interrupted streak and capped recovery passed')
