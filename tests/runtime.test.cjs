'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {start,MAINNET}=require('../backend/runtime.cjs'),{apiServer}=require('../backend/http.cjs');
test('one runtime serves website, admin, API and health without a private key; new payment fails closed',async()=>{
 const app=await start({PORT:'0',DRAW_ORIGIN:'http://localhost',DRAW_ISSUER_KEY:''});const base='http://127.0.0.1:'+app.server.address().port;
 try{for(const route of ['/','/vault-admin.html','/paid-draw.js','/app-config.js']){const response=await fetch(base+route);assert.equal(response.status,200,route);assert.ok(response.headers.get('content-type').includes(route.endsWith('.js')?'javascript':'html'));}
 const config=await(await fetch(base+'/api/config')).json();assert.equal(config.enabled,false);assert.equal(config.chainId,56);assert.equal(config.vault,MAINNET.vault);assert.equal(config.token,MAINNET.token);assert.equal(config.reason,'issuerNotConfigured');assert.equal(JSON.stringify(config).includes('DRAW_ISSUER_KEY'),false);
 assert.equal((await(await fetch(base+'/healthz')).json()).status,'ok');assert.equal((await fetch(base+'/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"count":5}'})).status,503);
 for(const route of ['/.env','/backend/start.cjs','/node_modules/ethers/package.json','/%2eenv','/%5c..%5cbackend%5c.env'])assert.equal((await fetch(base+route)).status,404,route);
 }finally{await app.close();}
});
test('HTTP refuses oversized and non-JSON writes without exposing internals',async()=>{const service={account(){return '0x1';}};const app=await apiServer(service,{origin:'http://localhost',port:0,staticRoot:path.resolve(__dirname,'../dist')});const base='http://127.0.0.1:'+app.address().port;
 try{assert.equal((await fetch(base+'/api/orders',{method:'POST',body:'abc'})).status,415);assert.equal((await fetch(base+'/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({padding:'a'.repeat(10000)})})).status,413);assert.equal((await fetch(base+'/api/config',{headers:{Origin:'https://evil.example'}})).status,403);}finally{await new Promise(r=>app.close(r));}
});

test('exact approved frontend origins work through the API while unlisted origins are refused',async()=>{const app=await apiServer({challenge:address=>({address,message:'sign-in only'})},{origin:'https://flapauripact.xyz',allowedOrigins:['https://www.flapauripact.xyz'],port:0});const base='http://127.0.0.1:'+app.address().port;try{for(const origin of ['https://flapauripact.xyz','https://www.flapauripact.xyz']){const r=await fetch(base+'/api/challenge',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({address:'0x1'})});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),origin);}assert.equal((await fetch(base+'/api/challenge',{method:'POST',headers:{Origin:'https://flapauripact.xyz.evil.example','Content-Type':'application/json'},body:'{}'})).status,403);}finally{await new Promise(r=>app.close(r));}});
