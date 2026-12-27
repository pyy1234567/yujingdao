import './build.mjs'
import http from 'node:http'
import {readFile} from 'node:fs/promises'
const port=Number(process.env.PORT||4173)
const host=process.argv.includes('--lan')?'0.0.0.0':'127.0.0.1'
http.createServer(async(req,res)=>{
  const path=req.url.split('?')[0]
  const file=new Map([['/','index.html'],['/index.html','index.html'],['/gull.webp','gull.webp']]).get(path)
  if(!file||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end();return}
  try{
    const bytes=await readFile('dist/'+file)
    res.writeHead(200,{'Content-Type':file.endsWith('.webp')?'image/webp':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(bytes)
  }catch{res.writeHead(500);res.end()}
}).listen(port,host,()=>console.log(`Local http://127.0.0.1:${port}/ (\u0062ind ${host})`))
