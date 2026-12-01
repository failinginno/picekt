const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../dist/i18n.js'),'utf8');const ctx={URLSearchParams,location:{search:''},localStorage:{getItem:()=>null}};vm.createContext(ctx);vm.runInContext(source+'\nglobalThis.copy=COPY;globalThis.cardNames=CARD_NAMES;globalThis.translate=tr;globalThis.language=()=>currentLang;globalThis.setLanguage=l=>currentLang=l;',ctx);
assert.equal(ctx.language(),'en');for(const [k,values]of Object.entries(ctx.copy)){assert.equal(values.length,4,k);const placeholders=s=>[...s.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',');for(const value of values){assert.equal(typeof value,'string');assert.ok(value.length,k);assert.equal(placeholders(value),placeholders(values[0]),'placeholder drift: '+k)}}
for(const values of Object.values(ctx.cardNames))assert.equal(values.length,4);
const ui=fs.readFileSync(path.join(__dirname,'../dist/game-ui.js'),'utf8');for(const m of ui.matchAll(/\btr\('([^']+)'/g))if(!['room','rule','log'].includes(m[1]))assert.ok(ctx.copy[m[1]],'missing '+m[1]);
assert.equal(ctx.translate('keys',{n:1}),'1 key');assert.equal(ctx.translate('keys',{n:2}),'2 keys');for(const lang of ['en','zh','ja','ko']){ctx.setLanguage(lang);assert.ok(ctx.translate('rulesTitle').includes('AURIPACT'));assert.ok(!ctx.translate('resultCopy',{n:2,v:6}).includes('{'));}
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');const inline=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');new Function(source+'\n'+ui+'\n'+inline);
console.log('PASS: English default, four-language copy, card names, interpolation parity, UI keys and singular/plural.');

