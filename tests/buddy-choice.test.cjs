const assert=require('node:assert/strict'),{BuddyGame,KEY}=require('../dist/buddy-engine.js');
const m=new Map,store={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};const g=new BuddyGame(store);
function solvent(game=g){const s=game.s;assert.ok(s.reserved<=s.balance);assert.equal(s.cards.filter(c=>!c.redeemed).reduce((n,c)=>n+c.amount,0)+(s.pending?.reserved||0),s.reserved);assert.equal(s.balance+s.received,s.taxReceived);assert.ok(s.remaining>=0&&s.remaining<=s.balance-s.reserved);assert.ok(game.valid(s))}
const offers=g.draw();assert.equal(offers.length,5);assert.equal(new Set(offers.map(c=>c.artIndex)).size,5);assert.equal(g.s.cards.length,0);assert.equal(g.s.drawsToday,1);assert.equal(g.s.reserved,Math.max(...offers.map(c=>c.amount)));solvent();
assert.deepEqual(g.draw(),offers);assert.equal(g.s.drawsToday,1);const restored=new BuddyGame(store);assert.deepEqual(restored.draw(),offers);assert.equal(restored.s.drawsToday,1);
const before=g.s.remaining,reserve=g.s.pending.reserved,chosen=g.choose(offers[0].id);assert.equal(g.s.cards.length,1);assert.equal(g.s.pending,null);assert.equal(g.s.reserved,chosen.amount);assert.equal(g.s.remaining,before+reserve-chosen.amount);assert.throws(()=>g.choose(offers[1].id),/usedError/);assert.throws(()=>g.draw(),/dailyError/);solvent();
g.holdings(0);g.redeem(chosen.id);assert.throws(()=>g.redeem(chosen.id),/usedError/);assert.throws(()=>g.draw(),/holdError/);solvent();
g.holdings(5000000);g.nextDay();assert.equal(g.allowance(),3);for(let i=0;i<3;i++){const options=g.draw();g.choose(options[i].id);solvent()}assert.throws(()=>g.draw(),/dailyError/);
g.holdings(10000000);g.nextDay();assert.equal(g.allowance(),5);const pending=g.draw(),oldReserve=g.s.pending.reserved;g.nextDay();const nextBudget=g.s.remaining;const nextCard=g.choose(pending[0].id);assert.equal(g.s.remaining,nextBudget);assert.ok(oldReserve>=nextCard.amount);solvent();
const budget=g.s.budget;g.tax(10000000);assert.equal(g.s.budget,budget);solvent();
for(let day=0;day<100;day++){g.nextDay();for(let i=0;i<g.allowance();i++){if(g.reason())break;const p=g.draw();const c=g.choose(p[i%5].id);if(i%2)g.redeem(c.id);solvent()}}
const old={...require('../dist/buddy-engine.js').fresh(),v:1};delete old.pending;store.setItem(KEY,JSON.stringify(old));const migrated=new BuddyGame(store);assert.equal(migrated.s.v,2);assert.equal(migrated.s.cards.length,0);solvent(migrated);
g.reset();g.s.balance=g.s.budget=g.s.remaining=g.s.taxReceived=0;assert.throws(()=>g.draw(),/fundError/);
console.log('PASS: five unique candidates, choose exactly one, one quota per pack, stable pending reload, unused reserve refunds, no repeat selection/redemption, old-save migration, 1/3/5 tiers and 100-day solvency.');
