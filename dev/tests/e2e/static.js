const http=require('http'),fs=require('fs'),path=require('path');const root=process.argv[2],port=+process.argv[3];
const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.css':'text/css','.webmanifest':'application/json','.webp':'image/webp'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});r.end(d);});}).listen(port);
