const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const adapter=fs.readFileSync(require('node:path').join(__dirname,'../dist/game-ui.js'),'utf8').split('\n')[0]+'\nglobalThis.adapter=vaultStorage;';
const location={hash:''};let blocked=true;const localStorage={getItem:()=>null,setItem(){if(blocked)throw Error('storage blocked')}};
const context={location,localStorage,history:{replaceState(a,b,url){location.hash=url}},btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary'),escape,unescape,encodeURIComponent,decodeURIComponent};
vm.createContext(context);vm.runInContext(adapter,context);context.adapter.setItem('state','{"keys":5,"name":"金库"}');assert.equal(context.adapter.mode,'link');
const restored={...context};vm.createContext(restored);vm.runInContext(adapter,restored);assert.equal(restored.adapter.getItem('state'),'{"keys":5,"name":"金库"}');
blocked=false;restored.adapter.setItem('state','{"keys":6}');assert.equal(restored.adapter.getItem('state'),'{"keys":6}');
console.log('PASS: blocked storage fallback, Unicode snapshot reload, link-mode reset persists even when local writes recover.');
