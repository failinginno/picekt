const assert=require('node:assert/strict');const {Game,CATALOG,KEY}=require('../dist/engine.js');
function storage(){const m=new Map;return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}}
const store=storage(),g=new Game(store);assert.equal(g.s.keys,6);assert.throws(()=>g.select(1));
const first=g.open();assert.equal(first.length,5);assert.notEqual(first[4].tier,'common');assert.equal(g.s.keys,5);
const restored=new Game(store);assert.deepEqual(restored.open(),first);assert.equal(restored.s.keys,5);assert.throws(()=>restored.craft());
g.settle(true);assert.equal(g.s.opened,1);assert.ok(g.s.charge>=10);assert.throws(()=>g.settle(true));
g.claim('first');assert.equal(g.s.keys,6);assert.throws(()=>g.claim('first'));
const twin=new Game(storage());assert.deepEqual(twin.open(),first);
let loops=0;while(g.s.charge<100&&loops++<20){if(g.s.keys<1){while(g.s.shards>=12)g.craft();if(g.s.keys<1)g.supply('test-day-'+loops)}g.open();g.settle(true);for(const m of g.missions())if(m.ready&&!g.s.claimed.includes(m.id))g.claim(m.id)}
assert.ok(g.s.charge>=100);const contribution=g.s.contributed,charge=g.s.charge,keys=g.s.keys;g.vault();assert.equal(g.s.owned['vault-relic'],1);assert.equal(g.s.charge,charge-100);assert.equal(g.s.contributed,contribution);assert.equal(g.s.keys,keys+3);g.select(1);assert.equal(g.s.room,1);
const saved=new Game(store);assert.deepEqual(saved.s,g.s);assert.ok(saved.valid(saved.s));
g.supply('2026-11-24');assert.throws(()=>g.supply('2026-11-24'));
const before=g.s.keys;g.craft();assert.equal(g.s.keys,before+1);
g.s.owned['solar-common']=4;const count=g.s.owned['solar-common'];g.recycle();assert.equal(g.s.owned['solar-common'],1);assert.ok(count>1);
g.reset();assert.equal(g.s.keys,6);assert.equal(g.s.charge,0);assert.deepEqual(g.s.owned,{});
for(let i=0;i<100;i++){g.s.keys=10;g.s.contributed=500;g.select(i%3);const cards=g.open();assert.ok(cards.every(c=>CATALOG.includes(c)));assert.notEqual(cards[4].tier,'common');g.settle(true);assert.ok(g.s.keys>=0&&g.s.shards>=0&&g.s.charge>=0)}
const bad=storage();bad.setItem(KEY,JSON.stringify({version:2,keys:-5}));assert.equal(new Game(bad).s.keys,6);
console.log('PASS: costs, locks, seeded replay, guaranteed rare, pending recovery, one-time settlement, missions, vault reward, persistence, salvage, supply, craft, reset, 100-pack invariants.');
