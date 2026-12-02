import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('./game',import.meta.url));
const types: Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const port=Number(process.env.PORT||8080);
createServer((request,response)=>{
  try {
    const url=new URL(request.url||'/','http://localhost');
    const path=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!path.startsWith(root+sep)||!statSync(path).isFile()){response.writeHead(404).end();return;}
    response.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});
    response.end(readFileSync(path));
  }catch{response.writeHead(404).end();}
}).listen(port,'127.0.0.1',()=>console.log('BRINE//VECTOR at http://127.0.0.1:'+port));
