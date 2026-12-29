import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
export function fixture(){
 const db=new DatabaseSync(':memory:')
 for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+file,'utf8'))
 return {raw:db,prepare(sql){
  const stmt=db.prepare(sql)
  return {bind(...v){return {run:()=>({meta:stmt.run(...v)}),first:()=>stmt.get(...v),query:()=>({results:stmt.all(...v)})}}}
 },batch:(stmts)=>stmts.map(s=>s.query())}
}
