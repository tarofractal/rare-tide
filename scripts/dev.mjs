import worker from '../worker/index.js'
import {fixture} from './fixture.mjs'
import {createServer} from 'node:http'
const DB=fixture()
createServer(async (req,res)=>{
 try{
 const chunks=[]
 for await (const part of req)chunks.push(part)
 const r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined}),{DB})
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch(err){console.error(err);res.writeHead(500);res.end()}
}).listen(Number(process.argv[process.argv.indexOf('--port')+1])||3000,'127.0.0.1')
