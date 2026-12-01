(function(root){
 'use strict';
 const KEY='prismvia.preview.v5',UNIT=1e9,UNIT_COST=1,COUPON_SCALE=1000000,DENOMINATOR=1000000;
 const TIERS=['common','uncommon','rare','epic','ultra'];
 const POLICY=typeof module!=='undefined'&&module.exports?require('./reward-policy.js'):root.PrismRewardPolicy;
 const RATE_PPM=POLICY.rates; // 0.5 / 5 / 10 / 30 / 60 percent, sequential remaining balance.
 const WEIGHTS=[740000,180000,60000,15000,5000]; // 74 / 18 / 6 / 1.5 / 0.5 percent before gold cap.
 const ART_CATALOG=typeof module!=='undefined'&&module.exports?require('./art-catalog.js'):root.PrismArtCatalog;
 const ART_BY_TIER=ART_CATALOG.artByTier;
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const sum=values=>values.reduce((a,b)=>a+b,0);
 const amountFor=(available,tier)=>Number(BigInt(available)*BigInt(RATE_PPM[tier])/BigInt(DENOMINATOR));
 const addressValid=value=>/^0x[0-9a-fA-F]{40}$/.test(value)&&!/^0x0{40}$/i.test(value);
 function sampleTiers(count,random){
  if(![1,5].includes(count))throw Error('drawCountError');
  const tiers=[];let gold=false;
  for(let i=0;i<count;i++){
   const weights=WEIGHTS.map((weight,tier)=>tier===4&&gold?0:weight);
   let pick=random()*sum(weights),tier=0;
   for(;tier<4;tier++){if(pick<weights[tier])break;pick-=weights[tier];}
   if(tier===4)gold=true;tiers.push(tier);
  }
  return tiers;
 }
 const fresh=()=>({version:5,balance:UNIT,reserved:0,received:0,deposited:UNIT,cards:[],nextId:1,seed:20261126,
  pending:null,paused:false,retired:false,migration:null,clockOffset:0,history:[],tokenBalance:5000000,
  tokensPaid:0,feeBalance:0,feeRecipient:null,couponBalance:10*COUPON_SCALE,couponsUsed:0});
 class PreviewGame{
  constructor(storage,now=()=>Date.now()){
   this.storage=storage;this.now=now;this.s=fresh();
   try{
    const raw=storage?.getItem(KEY)||storage?.getItem('prismvia.preview.v4')||storage?.getItem('prismvia.preview.v3');
    const data=JSON.parse(raw||'null');
    if(this.valid(data))this.s={...fresh(),...data};
    else if([3,4].includes(data?.version))this.migrate(data);
   }catch{}
  }
  migrate(data){
   const previous=data.cards.map(card=>({...card,tier:data.version===3?[0,2,3,4][card.tier]:card.tier,revealed:true}));
   const saved={...fresh(),balance:data.balance,received:data.received,deposited:data.deposited,cards:previous,
    nextId:data.nextId,seed:data.seed,paused:data.paused,retired:data.retired,migration:data.migration,
    clockOffset:data.clockOffset,history:data.history,tokenBalance:data.tokenBalance??5000000,
    tokensPaid:data.tokensConsumed??0,feeBalance:0,reserved:sum(previous.filter(card=>!card.redeemed).map(card=>card.amount))};
   if(data.version===4&&data.pending?.cardIds?.length===5)saved.pending={cardIds:[...data.pending.cardIds],count:5};
   if(!this.valid(saved))throw Error('invalidVault');this.s=saved;this.save();
  }
  valid(s){
   if(!s||s.version!==5||!Array.isArray(s.cards)||!Array.isArray(s.history))return false;
   if(s.couponBalance!==undefined&&!integer(s.couponBalance)||s.couponsUsed!==undefined&&!integer(s.couponsUsed))return false;
   if(!['balance','reserved','received','deposited','nextId','seed','clockOffset','tokenBalance','tokensPaid','feeBalance'].every(key=>integer(s[key])))return false;
   if(s.feeRecipient!==null&&!addressValid(s.feeRecipient))return false;
   if(typeof s.paused!=='boolean'||typeof s.retired!=='boolean')return false;
   if(s.migration&&(!addressValid(s.migration.target)||!integer(s.migration.at)))return false;
   if(!s.cards.every(c=>c&&integer(c.id)&&c.id>0&&c.id<s.nextId&&integer(c.artIndex)&&c.artIndex<=ART_CATALOG.maxArtIndex&&integer(c.tier)&&c.tier<5&&integer(c.amount)&&(c.amount>0||c.collectibleOnly===true&&c.source==='fusion'&&c.amount===0&&c.redeemed&&c.revealed)&&typeof c.revealed==='boolean'&&typeof c.redeemed==='boolean'))return false;
   if(new Set(s.cards.map(c=>c.id)).size!==s.cards.length)return false;
   if(s.pending&&(![1,5].includes(s.pending.count)||s.pending.cardIds?.length!==s.pending.count||new Set(s.pending.cardIds).size!==s.pending.count||s.pending.cardIds.some(id=>!s.cards.some(c=>c.id===id))))return false;
   return s.reserved<=s.balance&&sum(s.cards.filter(c=>!c.redeemed).map(c=>c.amount))===s.reserved;
  }
  save(){try{this.storage?.setItem(KEY,JSON.stringify(this.s));}catch{}}
  free(){return this.s.balance-this.s.reserved;}
  time(){return this.now()+this.s.clockOffset;}
  random(){this.s.seed=(Math.imul(this.s.seed,1664525)+1013904223)>>>0;return this.s.seed/4294967296;}
  reason(count=5){
   if(this.s.pending)return null;
   if(![1,5].includes(count))return 'drawCountError';
   if(this.s.retired)return 'retiredError';if(this.s.paused)return 'pausedError';
   if(this.s.tokenBalance<POLICY.minimumHoldingTokens)return 'holdingRequired';
   if(this.free()<20000)return 'fundError';
   return this.s.couponBalance<count*COUPON_SCALE?'couponError':null;
  }
  log(type,amount=0,target=''){this.s.history.unshift({type,amount,target,at:this.time()});this.s.history=this.s.history.slice(0,100);}
  draw(count=5){
   if(this.s.pending)return this.s.pending.cardIds.map(id=>this.s.cards.find(card=>card.id===id));
   const error=this.reason(count);if(error)throw Error(error);
   const snapshot=this.free(),tiers=sampleTiers(count,()=>this.random()),cards=[];let remaining=snapshot;
   for(const tier of tiers){
    const arts=ART_BY_TIER[tier],used=cards.filter(c=>c.tier===tier).map(c=>c.artIndex),unused=arts.filter(art=>!used.includes(art));
    const choices=unused.length?unused:arts;const basis=remaining,amount=amountFor(basis,tier);remaining-=amount;
    cards.push({id:this.s.nextId+cards.length,tier,artIndex:choices[Math.floor(this.random()*choices.length)],
     amount,basis,source:'preview',revealed:false,redeemed:false,at:this.time(),snapshot});
   }
   const liability=sum(cards.map(c=>c.amount));
   if(liability>this.free()||cards.some(c=>c.amount<1))throw Error('fundError');
   this.s.nextId+=count;this.s.reserved+=liability;this.s.couponBalance-=count*COUPON_SCALE;this.s.couponsUsed+=count;
   
   this.s.cards.unshift(...cards);this.s.pending={cardIds:cards.map(c=>c.id),count};
   this.log('draw',liability);this.save();return cards;
  }
  reveal(id){const card=this.s.cards.find(c=>c.id===id);if(!card)throw Error('usedError');card.revealed=true;this.save();return card;}
  revealAll(){if(this.s.pending)for(const id of this.s.pending.cardIds)this.reveal(id);}
  fuse(ids){
   if(!Array.isArray(ids)||ids.length!==5||new Set(ids).size!==5)throw Error('fusionInvalid');
   const cards=ids.map(id=>this.s.cards.find(c=>c.id===id));
   if(cards.some(c=>!c||!c.revealed||!c.redeemed||c.fusionUsed)||cards[0].tier>=4||cards.some(c=>c.tier!==cards[0].tier))throw Error('fusionInvalid');
   const tier=cards[0].tier,success=this.random()<.5;let card=null;
   if(success){const pool=ART_BY_TIER[tier+1];card={id:this.s.nextId++,tier:tier+1,artIndex:pool[Math.floor(this.random()*pool.length)],source:'fusion',collectibleOnly:true,amount:0,revealed:true,redeemed:true,at:this.time()};this.s.cards.unshift(card);}
   cards.forEach(c=>c.fusionUsed=true);const result={success,tier,card,materials:ids,created:this.time(),collectibleOnly:true};
   this.s.fusionHistory=[result,...(this.s.fusionHistory||[])].slice(0,20);this.save();return result;
  }
  finishPack(){this.s.pending=null;this.save();}
  redeem(id){const card=this.s.cards.find(c=>c.id===id);if(!card||card.redeemed)throw Error('usedError');if(!card.revealed)throw Error('revealFirst');this.s.reserved-=card.amount;this.s.balance-=card.amount;this.s.received+=card.amount;card.redeemed=true;this.log('claim',card.amount);this.save();return card.amount;}
  redeemMany(ids){const cards=[...new Set(ids)].map(id=>this.s.cards.find(c=>c.id===id));if(cards.some(c=>!c||c.redeemed))throw Error('usedError');if(cards.some(c=>!c.revealed))throw Error('revealFirst');let paid=0;for(const card of cards)paid+=this.redeem(card.id);return paid;}
  deposit(amount){if(!integer(amount)||amount<=0||!integer(this.s.balance+amount))throw Error('amountError');this.s.balance+=amount;this.s.deposited+=amount;this.s.couponBalance+=this.s.tokenBalance<POLICY.minimumHoldingTokens?0:Number(BigInt(amount)*BigInt(COUPON_SCALE)*BigInt(Math.min(this.s.tokenBalance,1000000000))/(50000000n*1000000000n));this.log('deposit',amount);this.save();}
  addCoupons(count=5){if(!integer(count)||count<1||!integer(this.s.couponBalance+count*COUPON_SCALE))throw Error('amountError');this.s.couponBalance+=count*COUPON_SCALE;this.save();}
  addTokens(amount=5000000){if(!integer(amount)||amount<=0||!integer(this.s.tokenBalance+amount))throw Error('amountError');this.s.tokenBalance+=amount;this.save();}
  setFeeRecipient(address){if(!addressValid(address))throw Error('addressError');this.s.feeRecipient=address;this.save();}
  pause(paused){if(!paused&&(this.s.retired||this.s.migration))throw Error('retiredError');this.s.paused=paused;this.log(paused?'pause':'resume');this.save();}
  scheduleMigration(target,reason){if(!addressValid(target))throw Error('addressError');if(!reason?.trim())throw Error('reasonError');if(this.s.migration)throw Error('pendingError');this.s.migration={target,reason:reason.trim(),at:this.time()+172800000};this.s.paused=true;this.log('schedule',0,target);this.save();}
  cancelMigration(){if(!this.s.migration)throw Error('noPendingError');this.s.migration=null;this.log('cancel');this.save();}
  executeMigration(){const p=this.s.migration;if(!p)throw Error('noPendingError');if(this.time()<p.at)throw Error('delayError');const amount=this.free();if(!amount)throw Error('fundError');this.s.balance-=amount;this.s.retired=true;this.s.paused=true;this.s.migration=null;this.log('migrate',amount,p.target);this.save();return amount;}
  advanceDelay(){this.s.clockOffset+=172800000;this.save();}
  reset(){this.s=fresh();this.save();}
 }
 const api={PreviewGame,KEY,UNIT,UNIT_COST,COUPON_SCALE,TIERS,RATE_PPM,WEIGHTS,DENOMINATOR,ART_BY_TIER,amountFor,sampleTiers,fresh};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PreviewEngine=api;
})(typeof window!=='undefined'?window:globalThis);
