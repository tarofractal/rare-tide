// The public state omits player credentials and future questions.
const reply=(x,status=200)=>Response.json(x,{status,headers:{'cache-control':'no-store'}})
function snapshot(r,index,code,error){
 const {deck,players,...state}=r
 return reply({...state,players:players.map(({key,...p})=>p),me:index,code,error,now:Date.now()})
}
async function scores(db,b){
 const today=dailyDate(),date=b.day
 if(date!==today&&date!==dailyDate(new Date(Date.now()-86400000)))return reply({error:'集計期間外です'},400)
 if(!Array.isArray(b.list)||b.list.length!==8||!/^[a-f0-9-]{36}$/.test(b.id))return reply({error:'記録が不正です'},400)
 let score=0
 for(const [i,q] of expedition(date).questions.entries()){
  if(b.list[i]===null)continue
  const v=evaluateAnswer(q,String(b.list[i]))
  if(!v.canonical)return reply({error:'採点できません'},400)
  score+=v.gain
 }
 const [,data]=await db.batch([
  db.prepare('INSERT OR IGNORE INTO runs(id,day,score) VALUES(?,?,?)').bind(b.id,date,score),
  db.prepare('SELECT score,COUNT(*) AS n FROM runs WHERE day=? GROUP BY score ORDER BY score').bind(date)
 ])
 return reply({score,points:data.results})
}
async function action(db,b){
 if(b.op==='score')return scores(db,b)
 if(typeof b.key!=='string'||!/^[a-f0-9-]{36}$/.test(b.key))return reply({error:'接続を更新してください'},400)
 const now=Date.now(),expiry=now+7200000
 if(b.op==='create'){
  await db.prepare('DELETE FROM rooms WHERE expires < ?').bind(now).run()
  for(let j=0;j<5;j++){
   const code=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
   const room=roomOf(player(b.key,b))
   const insert=await db.prepare('INSERT OR IGNORE INTO rooms(code,rev,body,expires) VALUES(?,0,?,?)').bind(code,JSON.stringify(room),expiry).run()
   if(insert.meta.changes){room.rev=0;return snapshot(room,0,code)}
  }
  return reply({error:'もう一度お試しください'},503)
 }
 const code=String(b.code)
 if(!/^[A-Z2-9]{6}$/.test(code))return reply({error:'6文字の部屋コードを入力してね'},400)
 for(let tries=0;tries<5;tries++){
  const data=await db.prepare('SELECT rev,body FROM rooms WHERE code=? AND expires>?').bind(code,now).first()
  if(!data)return reply({error:'部屋が見つかりません',gone:true},404)
  const r=JSON.parse(data.body);r.rev=data.rev
  if(r.rules!==2)return reply({error:'新しいルールで部屋を作り直してください',gone:true},409)
  let me=r.players.findIndex(p=>p.key===b.key),error=''
  if(me<0){
   if(b.op!=='join')return reply({error:'部屋を退出しました',gone:true},403)
   if(r.phase!=='lobby'||r.players.length>=4)return reply({error:'満員か、対戦中の部屋です'},409)
   const newcomer=player(b.key,b)
   const base=newcomer.name.slice(0,7)
   for(let i=2;r.players.some(p=>p.name===newcomer.name);i++)newcomer.name=base+i
   me=r.players.push(newcomer)-1
  }else if(b.op==='leave'){
   if(r.phase==='end')return reply({ok:true})
   if(r.phase==='play'){
    r.players[me].hp=0;r.players[me].left=true
    if(me===r.turn||r.players.filter(p=>p.hp).length<2){
     r.event=null;r.seq++;advance(r,now,true)
    }
   }else r.players.splice(me,1)
   if(!r.players.some(p=>!p.left)){
    const del=await db.prepare('DELETE FROM rooms WHERE code=? AND rev=?').bind(code,data.rev).run()
    if(!del.meta.changes)continue
    return reply({ok:true})
   }
  }else if(r.phase==='play'&&now>=r.until)playMove(r,null,now)
  else if(b.op==='typing'){
   // Each write belongs to the active seat and turn. A delayed request cannot
   // bring an old draft back, even when the same seat gets the next turn.
   if(r.phase!=='play'||r.turn!==me||b.seq!==r.seq||now<r.startAt||
      !Number.isSafeInteger(b.id)||b.id<=r.draftId||typeof b.value!=='string')return reply({ok:false})
   r.draftId=b.id
   r.draft=Array.from(b.value.replace(/[\p{Cc}\p{Cf}]/gu,'')).slice(0,32).join('')
  }
  else if(b.op==='begin'&&me===0&&r.phase==='lobby'&&r.players.length>1)beginRound(r,now)
  else if(b.op==='move'&&r.phase==='play'&&r.turn===me&&b.seq===r.seq){
   error=playMove(r,b.pass?null:String(b.value||'').slice(0,60),now)
   if(error)return snapshot(r,me,code,error)
  }else return snapshot(r,me,code,b.op==='move'?'手番が変わりました':'')
  r.rev++;const saved=await db.prepare('UPDATE rooms SET rev=rev+1,body=?,expires=? WHERE code=? AND rev=?').bind(JSON.stringify(r),expiry,code,data.rev).run()
  if(saved.meta.changes)return b.op==='leave'||b.op==='typing'?reply({ok:true}):snapshot(r,me,code)
 }
 return reply({error:'再接続しています'},503)
}
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname==='/api/game'&&req.method==='POST'){
  if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return reply({},403)
  const raw=await req.text()
  if(raw.length>2400)return reply({},413)
  let body
  try{body=JSON.parse(raw)}catch{return reply({},400)}
  if(!body||typeof body!=='object')return reply({},400)
  return action(env.DB,body)
 }
 if(url.pathname==='/favicon.ico')return new Response(null,{status:204})
 if(url.pathname!=='/')return new Response('Not found',{status:404})
 return new Response(gamePage,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'}})
}}
