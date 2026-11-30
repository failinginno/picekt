(function(root){
const KEY='bnb-buddy-demo-v1',UNIT=1e9,THRESHOLD=1000000;
const fresh=()=>({v:2,pending:null,seed:20261125,balance:100000000,reserved:0,budget:20000000,remaining:20000000,holdings:1000000,qualified:true,day:0,lastDraw:-1,drawsToday:0,snapshotHoldings:1000000,cards:[],nextId:1,received:0,taxReceived:100000000});
class BuddyGame{
 constructor(storage){this.storage=storage;this.s=fresh();try{const raw=storage?.getItem(KEY);const s=raw?JSON.parse(raw):null;if(s&&(s.v===1||s.v===2)){s.v=2;s.pending=s.pending||null;if(this.valid(s))this.s=s}}catch{}}
 valid(s){return ['balance','reserved','budget','remaining','holdings','day','nextId','received','taxReceived','drawsToday','snapshotHoldings'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&s.reserved<=s.balance&&s.remaining<=s.balance-s.reserved&&Array.isArray(s.cards)&&s.cards.every(c=>Number.isSafeInteger(c.amount)&&c.amount>0&&Number.isInteger(c.artIndex)&&c.artIndex>=0&&c.artIndex<9)&&s.cards.filter(c=>!c.redeemed).reduce((n,c)=>n+c.amount,0)+(s.pending?.reserved||0)===s.reserved&&(!s.pending||(s.pending.options?.length===5&&s.pending.options.every(c=>Number.isSafeInteger(c.amount)&&c.amount>0&&Number.isInteger(c.artIndex)&&c.artIndex>=0&&c.artIndex<9)&&Math.max(...s.pending.options.map(c=>c.amount))===s.pending.reserved));}
 save(){this.storage?.setItem(KEY,JSON.stringify(this.s))}
 random(){this.s.seed=(Math.imul(this.s.seed,1664525)+1013904223)>>>0;return this.s.seed/4294967296}
 allowance(){const h=Math.min(this.s.holdings,this.s.snapshotHoldings);return h>=10000000?5:h>=5000000?3:h>=1000000?1:0}
 reason(){if(this.s.pending)return null;if(!this.s.qualified||this.s.holdings<THRESHOLD)return 'holdError';if(this.s.drawsToday>=this.allowance())return 'dailyError';if(this.s.remaining<1000||this.s.balance-this.s.reserved<1000)return 'fundError';return null}

 draw(){
   if(this.s.pending)return this.s.pending.options;
   const error=this.reason();if(error)throw Error(error);
   const available=Array.from({length:9},(_,artIndex)=>({artIndex,tier:Math.floor(artIndex/3)})),options=[];
   for(let i=0;i<5;i++){
     const total=available.reduce((n,c)=>n+[70,25,5][c.tier]/3,0);let r=this.random()*total,at=available.length-1;
     for(let j=0;j<available.length;j++){r-=[70,25,5][available[j].tier]/3;if(r<0){at=j;break}}
     const c=available.splice(at,1)[0],amount=Math.min(this.s.remaining,this.s.balance-this.s.reserved,Math.max(1000,Math.floor(this.s.budget*[.5,1,3][c.tier]/100)));
     options.push({...c,id:'choice-'+i,amount});
   }
   const reserved=Math.max(...options.map(c=>c.amount));this.s.reserved+=reserved;this.s.remaining-=reserved;this.s.pending={options,reserved,day:this.s.day};this.s.lastDraw=this.s.day;this.s.drawsToday++;this.save();return options;
 }
 choose(optionId){
   const group=this.s.pending,c=group?.options.find(c=>c.id===optionId);if(!group||!c)throw Error('usedError');
   const refund=group.reserved-c.amount;this.s.reserved-=refund;if(group.day===this.s.day)this.s.remaining+=refund;
   const card={...c,id:this.s.nextId++,redeemed:false,day:group.day};this.s.cards.push(card);this.s.pending=null;this.save();return card;
 }

 redeem(id){const c=this.s.cards.find(c=>c.id===id);if(!c||c.redeemed)throw Error('usedError');if(this.s.balance<c.amount||this.s.reserved<c.amount)throw Error('fundError');this.s.balance-=c.amount;this.s.reserved-=c.amount;this.s.received+=c.amount;c.redeemed=true;this.save();return c.amount}
 tax(amount){if(!Number.isSafeInteger(amount)||amount<=0)throw Error('fundError');this.s.balance+=amount;this.s.taxReceived+=amount;this.save()}
 nextDay(){this.s.day++;this.s.drawsToday=0;this.s.snapshotHoldings=this.s.holdings;this.s.budget=Math.floor((this.s.balance-this.s.reserved)*.2);this.s.remaining=this.s.budget;this.s.qualified=this.s.holdings>=THRESHOLD;this.save()}
 holdings(amount){this.s.holdings=amount;this.s.qualified=false;this.save()}
 reset(){this.s=fresh();this.save()}
}
const api={BuddyGame,UNIT,THRESHOLD,KEY,fresh};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BuddyEngine=api;
})(typeof window!=='undefined'?window:globalThis);
