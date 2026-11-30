(function(root){
 'use strict';
 const VERSION=2, KEY='vault-zero-save-v2';
 const FAMILIES=['solar','tidal','void'];
 const names={solar:['日珥种子','熔金核心','恒星之眼'],tidal:['潮汐水滴','深海棱镜','月海之心'],void:['虚空方块','引力之环','奇点之星']};
 const tiers=['common','rare','ultra'];
 const labels=['普通','稀有','传说'];
 const colors={solar:['#ffbd59','#f18b3b','#ffc95c'],tidal:['#77dbcd','#6fc0f5','#c5eafa'],void:['#ad9ee9','#c9a6f4','#e1b8fd']};
 const CATALOG=FAMILIES.flatMap((f,fi)=>tiers.map((tier,ti)=>({id:f+'-'+tier,name:names[f][ti],art:ti===0?['blip','cubit','blip'][fi]:ti===1?['facet','ringo','facet'][fi]:'nova',family:f,tier,label:labels[ti],mark:['●','◆','✦'][ti],no:String(fi*3+ti+1).padStart(3,'0'),color:colors[f][ti],value:[2,6,15][ti]})));
 CATALOG.push({id:'vault-relic',name:'零号遗物',art:'sparkle',family:'vault',tier:'ultra',label:'金库限定',mark:'◈',no:'000',color:'#f5da9a',value:20});
 const ROOMS=[{name:'曙光库',en:'DAWN',cost:1,unlock:0,odds:[.8,.18,.02],last:[0,.93,.07],color:'#806b42'},{name:'潮汐库',en:'TIDE',cost:2,unlock:100,odds:[.5,.4,.1],last:[0,.8,.2],color:'#396b72'},{name:'奇点库',en:'SINGULARITY',cost:3,unlock:250,odds:[.3,.5,.2],last:[0,.55,.45],color:'#65517d'}];
 const fresh=()=>({version:VERSION,seed:20261124,keys:6,shards:0,charge:0,contributed:0,opened:0,vaults:0,room:0,focus:'solar',owned:{},pending:null,claimed:[],supplyDate:'',history:[]});
 class Game{
 constructor(storage){this.storage=storage;this.storageOK=true;this.s=fresh();try{const raw=storage?.getItem(KEY);if(raw){const saved=JSON.parse(raw);if(saved.version===VERSION&&this.valid(saved))this.s=saved;}}catch{this.storageOK=false;}}
 valid(s){return ['seed','keys','shards','charge','contributed','opened','vaults','room'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&s.room<3&&FAMILIES.includes(s.focus)&&s.owned&&Object.entries(s.owned).every(([id,n])=>CATALOG.some(c=>c.id===id)&&Number.isSafeInteger(n)&&n>=0)&&Array.isArray(s.claimed)&&Array.isArray(s.history)&&(!s.pending||(Array.isArray(s.pending.ids)&&s.pending.ids.length===5&&s.pending.ids.every(id=>CATALOG.some(c=>c.id===id))));}
 save(){try{this.storage?.setItem(KEY,JSON.stringify(this.s));}catch{this.storageOK=false;}}
 log(text){this.s.history.unshift(text);this.s.history=this.s.history.slice(0,8);}
 random(){this.s.seed=(Math.imul(this.s.seed,1664525)+1013904223)>>>0;return this.s.seed/4294967296;}
 select(room){if(this.s.pending)throw Error('请先结算当前卡包');if(!ROOMS[room]||this.s.contributed<ROOMS[room].unlock)throw Error('金库尚未解锁');this.s.room=room;this.save();}
 focus(family){if(this.s.pending)throw Error('请先结算当前卡包');if(!FAMILIES.includes(family))throw Error('未知频率');this.s.focus=family;this.save();}
 open(){if(this.s.pending)return this.s.pending.ids.map(id=>CATALOG.find(c=>c.id===id));const room=ROOMS[this.s.room];if(this.s.keys<room.cost)throw Error('钥匙不足：可用 12 碎片合成，或领取每日补给');if(this.s.contributed<room.unlock)throw Error('金库尚未解锁');this.s.keys-=room.cost;const ids=[];for(let i=0;i<5;i++){const p=this.random(),odds=i===4?room.last:room.odds;let ti=p<odds[0]?0:p<odds[0]+odds[1]?1:2;const r=this.random(),others=FAMILIES.filter(f=>f!==this.s.focus),family=r<.6?this.s.focus:others[r<.8?0:1];ids.push(family+'-'+tiers[ti]);}this.s.pending={ids,room:this.s.room};this.log('已消耗 '+room.cost+' 把钥匙，打开'+room.name);this.save();return ids.map(id=>CATALOG.find(c=>c.id===id));}
 preview(){const seen={...this.s.owned};let duplicates=0,value=0;for(const id of this.s.pending?.ids||[]){if((seen[id]||0)>0){duplicates++;value+=CATALOG.find(c=>c.id===id).value;}seen[id]=(seen[id]||0)+1;}return {duplicates,value};}
 settle(salvage){if(!this.s.pending)throw Error('没有待结算卡包');let salvaged=0,gained=0,newCards=0;for(const id of this.s.pending.ids){const c=CATALOG.find(c=>c.id===id);if(salvage&&(this.s.owned[id]||0)>0){salvaged++;gained+=c.value;}else{if(!this.s.owned[id])newCards++;this.s.owned[id]=(this.s.owned[id]||0)+1;}}this.s.shards+=gained;this.s.charge+=10+gained;this.s.contributed+=10+gained;this.s.opened++;this.s.pending=null;this.log('探索结算：'+newCards+' 种新卡，充能 +'+(10+gained)+(salvaged?'，分解 '+salvaged+' 张重复卡':''));this.save();return {newCards,salvaged,gained};}
 recycle(){if(this.s.pending)throw Error('请先结算当前卡包');let count=0,value=0;for(const c of CATALOG){if(c.id==='vault-relic')continue;const n=Math.max(0,(this.s.owned[c.id]||0)-1);if(n){count+=n;value+=n*c.value;this.s.owned[c.id]=1;}}if(!count)throw Error('没有重复卡；每种卡都会保留一张');this.s.shards+=value;this.s.charge+=value;this.s.contributed+=value;this.log('回收 '+count+' 张重复卡，获得 '+value+' 碎片与充能');this.save();return value;}
 craft(){if(this.s.pending)throw Error('请先结算当前卡包');if(this.s.shards<12)throw Error('需要 12 碎片才能合成一把钥匙');this.s.shards-=12;this.s.keys++;this.log('12 碎片合成 1 把钥匙');this.save();}
 vault(){if(this.s.pending)throw Error('请先结算当前卡包');if(this.s.charge<100)throw Error('金库需要 100 充能');this.s.charge-=100;this.s.vaults++;this.s.keys+=3;this.s.shards+=20;this.s.owned['vault-relic']=(this.s.owned['vault-relic']||0)+1;this.log('金库开启：零号遗物 +1，钥匙 +3，碎片 +20');this.save();}
 missions(){const unique=Object.keys(this.s.owned).filter(k=>k!=='vault-relic'&&this.s.owned[k]>0).length;return [{id:'first',title:'第一次接触',detail:'完成 1 次探索',ready:this.s.opened>=1,reward:1},{id:'collector',title:'档案建立',detail:'收集 5 种探索卡',ready:unique>=5,reward:2},{id:'charger',title:'金库工程师',detail:'累计贡献 100 充能',ready:this.s.contributed>=100,reward:2},{id:'complete',title:'星图完成',detail:'收集全部 9 种探索卡',ready:unique===9,reward:5}];}
 claim(id){if(this.s.pending)throw Error('请先结算当前卡包');const m=this.missions().find(m=>m.id===id);if(!m?.ready||this.s.claimed.includes(id))throw Error('目标尚未完成或已经领取');this.s.claimed.push(id);this.s.keys+=m.reward;this.log('目标完成：'+m.title+'，钥匙 +'+m.reward);this.save();}
 supply(date){if(this.s.pending)throw Error('请先结算当前卡包');if(this.s.supplyDate===date)throw Error('今日补给已领取');this.s.supplyDate=date;this.s.keys+=3;this.log('领取每日补给：钥匙 +3');this.save();}
 reset(){this.s=fresh();this.save();}
 }
 const api={Game,CATALOG,ROOMS,FAMILIES,KEY,fresh};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.VaultEngine=api;
})(typeof window!=='undefined'?window:globalThis);
