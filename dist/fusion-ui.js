'use strict';
Object.assign(COPY,{
 fusionFullFX:['Full effects','完整特效','フル演出','전체 효과'],fusionReducedFX:['Reduced motion','精简动画','簡易演出','간소화 효과'],
 fusionClose:['Close','关闭','閉じる','닫기'],
 fusionTitle:['Spirit fusion','精灵合成','精霊合成','정령 합성'],
 fusionRules:['Fuse 5 cards of one grade. 50% success upgrades to the next grade; failure consumes all five. Claim BNB first. Fusion cards are collectibles with no BNB reward and can be fused again. Legendary is the final grade.','5 张同等级卡合成：50% 成功升一级，失败全部消耗。须先领取材料卡的 BNB。合成卡仅用于收藏，不产生 BNB，可继续合成；金卡为最高等级。','同ランク5枚。成功率50%で次ランクへ、失敗時は全消費。先にBNBを受領。合成カードはBNB報酬なしの収集専用、再合成可能。金が最高。','동급 5장, 성공률 50%. 성공 시 승급, 실패 시 전부 소모. 먼저 BNB를 수령하세요. 합성 카드는 BNB 보상 없이 수집·재합성이 가능합니다. 전설이 최고 등급입니다.'],
 fusionStart:['Fuse five · 50%','开始合成 · 50%','5枚を合成 · 50%','5장 합성 · 50%'],
 fusionEmpty:['No eligible cards yet. Claim BNB from revealed cards first, then refresh.','暂无可用材料。先为已揭晓卡片领取 BNB，再刷新。','素材なし。公開カードのBNBを受領後、更新してください。','재료가 없습니다. 공개된 카드의 BNB 수령 후 새로고침하세요.'],
 fusionSuccess:['Fusion succeeded','合成成功','合成成功','합성 성공'],fusionFailure:['Fusion failed','合成失败','合成失敗','합성 실패'],
 fusionConsumed:['All five materials were consumed.','5 张材料均已消耗。','素材5枚を消費しました。','재료 5장이 모두 소모되었습니다.'],
 fusionCollectible:['Collectible only · no BNB reward','收藏专属 · 无 BNB 奖励','収集専用 · BNB報酬なし','수집 전용 · BNB 보상 없음'],
 fusionCharging:['Gathering spirit energy…','精灵能量汇聚中…','精霊の力を集結中…','정령 에너지 집결 중…'],
 fusionAlign:['Aligning the five spirits','五灵共鸣 · 灵阵展开','五霊共鳴・陣を展開','다섯 정령 공명'],fusionConverge:['Transcending the threshold','能量汇聚 · 突破临界','力を集約・限界突破','에너지 집결 · 한계 돌파'],
 fusionRetry:['Recover pending fusion','恢复未完成合成','保留中の合成を復元','진행 중 합성 복구'],
 fusionHistory:['Recent fusions','最近合成','合成履歴','최근 합성'],fusionInvalid:['Choose five eligible cards of one grade.','请选择 5 张同等级且已领取 BNB 的卡。','同ランクの受領済みカード5枚を選択。','BNB 수령이 완료된 동급 카드 5장을 선택하세요.'],
 fusionLoad:['Refresh materials','刷新材料','素材を更新','재료 새로고침'],fusionOwned:['Available cards','可用收藏卡','利用可能カード','사용 가능한 카드']
});
let fusionEffectMode='full';try{fusionEffectMode=localStorage.getItem('prismvia.fusion.effects')||fusionEffectMode;}catch{}
let fusionData={cards:[],history:[]},fusionSelected=new Set(),fusionTier=0,fusionLoading=false,fusionOwner=null,fusionMode=null;
const fusionPendingKey=()=>`prismvia.fusion.pending.${config.chainId}.${config.vaultAddress}.${paidAccount}`;
const fusionPending=()=>{try{return JSON.parse(localStorage.getItem(fusionPendingKey())||'null');}catch{return null;}};
function previewFusionInventory(){return{cards:game.s.cards.filter(c=>c.revealed&&c.redeemed&&!c.fusionUsed),history:game.s.fusionHistory||[]};}
async function loadFusion(){
 if(fusionLoading)return;fusionLoading=true;fusionSelected.clear();fusionMode=mode;fusionOwner=walletInfo?.account;renderPanel();
 try{if(mode==='preview')fusionData=previewFusionInventory();else{await paidLogin();fusionOwner=paidAccount;fusionData=await paidAPI('/api/fusion');for(const c of liveCards.values())c.fusionUsed=fusionData.spent?.includes(c.id)||false;}}
 catch(e){fusionData={cards:[],history:[]};notify(errorText(e));}finally{fusionLoading=false;if(panel==='fusion')renderPanel();}
}
function fusionArtCard(c,extra=''){const meta=creatureMeta(c);return `<div class="fusion-card ${PreviewEngine.TIERS[c.tier]} ${extra}"><div class="fusion-art" style="${artStyle(c)}"></div><b>${esc(meta?.name[LANGS.indexOf(lang)]||tr('mystery'))}</b><small>${tr(PreviewEngine.TIERS[c.tier])}</small></div>`;}
function fusionHTML(){
 if(fusionMode!==mode||mode==='onchain'&&fusionOwner!==walletInfo?.account)fusionData={cards:[],history:[]};
 const cards=fusionData.cards.filter(c=>c.tier===fusionTier),owned=fusionData.cards.filter(c=>c.origin==='fusion'||c.collectibleOnly),pending=mode==='onchain'&&fusionPending();
 return `<p class="modal-sub">${tr('fusionRules')}</p><span class="status-pill">${tr(mode==='preview'?'previewNote':'chainNote')}</span><div class="fusion-effects-toggle">${['full','reduced'].map(v=>`<button class="outline-btn ${fusionEffectMode===v?'selected':''}" data-fusion-effects="${v}" aria-pressed="${fusionEffectMode===v}">${tr(v==='full'?'fusionFullFX':'fusionReducedFX')}</button>`).join('')}</div><div class="fusion-tabs">${PreviewEngine.TIERS.slice(0,4).map((t,i)=>`<button class="outline-btn ${fusionTier===i?'selected':''}" data-fusion-tier="${i}" ${busy?'disabled':''}>${tr(t)} → ${tr(PreviewEngine.TIERS[i+1])}</button>`).join('')}</div><div class="fusion-selected">${Array.from({length:5},(_,i)=>{const c=fusionData.cards.find(c=>String(c.id)===[...fusionSelected][i]);return c?fusionArtCard(c):'<div class="fusion-slot">＋</div>';}).join('')}</div><p class="fineprint">${fusionSelected.size} / 5 · ${tr('fusionCollectible')}</p><div class="panel-actions"><button class="outline-btn" data-fusion-load ${busy||fusionLoading?'disabled':''}>${tr('fusionLoad')}</button>${pending?`<button class="gold-btn" data-fusion-retry ${busy?'disabled':''}>${tr('fusionRetry')}</button>`:`<button class="gold-btn" data-fusion-start ${busy||fusionLoading||fusionSelected.size!==5?'disabled':''}>${tr('fusionStart')}</button>`}</div><div class="fusion-inventory">${cards.map(c=>`<button class="fusion-material ${fusionSelected.has(String(c.id))?'selected':''}" data-fusion-material="${esc(c.id)}" aria-pressed="${fusionSelected.has(String(c.id))}" ${busy?'disabled':''}>${fusionArtCard(c)}</button>`).join('')}</div>${!cards.length?`<p class="empty-state">${tr('fusionEmpty')}</p>`:''}<h3>${tr('fusionOwned')} · ${owned.length}</h3><div class="fusion-inventory">${owned.map(c=>fusionArtCard(c)).join('')}</div><h3>${tr('fusionHistory')}</h3>${fusionData.history.map((r,i)=>`<button class="fusion-history" data-fusion-result="${i}"><span>${tr(r.success?'fusionSuccess':'fusionFailure')} · ${tr(PreviewEngine.TIERS[r.tier])} → ${tr(PreviewEngine.TIERS[r.tier+1])}</span><small>${new Date(r.created).toLocaleString(lang)}</small></button>`).join('')}`;
}
const beforeFusionPanel=renderPanel;
renderPanel=function(){if(panel!=='fusion')return beforeFusionPanel();setText('modal-title',tr('fusionTitle'));$id('modal-content').innerHTML=fusionHTML();bindFusion();};
function bindFusion(){
 document.querySelectorAll('[data-fusion-effects]').forEach(b=>b.onclick=()=>{fusionEffectMode=b.dataset.fusionEffects;try{localStorage.setItem('prismvia.fusion.effects',fusionEffectMode);}catch{}renderPanel();});
 document.querySelector('[data-fusion-load]')?.addEventListener('click',loadFusion);
 document.querySelectorAll('[data-fusion-tier]').forEach(b=>b.onclick=()=>{fusionTier=Number(b.dataset.fusionTier);fusionSelected.clear();renderPanel();});
 document.querySelectorAll('[data-fusion-material]').forEach(b=>b.onclick=()=>{const id=b.dataset.fusionMaterial;if(fusionSelected.has(id))fusionSelected.delete(id);else if(fusionSelected.size<5)fusionSelected.add(id);renderPanel();});
 document.querySelector('[data-fusion-start]')?.addEventListener('click',()=>{const ids=[...fusionSelected],sourceMode=mode,account=walletInfo?.account;confirmAction(tr('fusionTitle'),tr('fusionRules'),()=>{if(sourceMode!==mode||account!==walletInfo?.account)return;runFusion(ids);});});
 document.querySelector('[data-fusion-retry]')?.addEventListener('click',()=>runFusion(null,true));
 document.querySelectorAll('[data-fusion-result]').forEach(b=>b.onclick=()=>showFusionResult(fusionData.history[Number(b.dataset.fusionResult)],[],false));
}
async function runFusion(ids,retry=false){
 if(busy)return;busy=true;let materials=fusionData.cards.filter(c=>ids?.includes(String(c.id))),result;render();
 try{
  if(mode==='preview')result=game.fuse(ids.map(Number));
  else{await paidLogin();let request=retry?fusionPending():null;if(!request){if(fusionPending())throw Error(tr('fusionRetry'));request={ids,requestId:crypto.randomUUID().replaceAll('-','')};localStorage.setItem(fusionPendingKey(),JSON.stringify(request));}
   if(!request)throw Error(tr('fusionInvalid'));materials=fusionData.cards.filter(c=>request.ids.includes(String(c.id)));result=await paidAPI('/api/fusion',request);localStorage.removeItem(fusionPendingKey());}
  fusionSelected.clear();await showFusionResult(result,materials,true);
 }catch(e){if(mode==='onchain'&&[400,404,409,422].includes(e.status))localStorage.removeItem(fusionPendingKey());notify(errorText(e));}finally{busy=false;render();if(panel==='fusion')await loadFusion();}
}
async function showFusionResult(result,materials,animate){
 const layer=document.createElement('div');layer.className='fusion-cinematic '+(fusionEffectMode==='full'?'full-effects':'reduced-effects');layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label',tr('fusionTitle'));
 const oldFocus=document.activeElement,reduced=fusionEffectMode==='reduced';
 layer.innerHTML=`<span class="forge-kicker">PRISMVIA / SPIRIT FORGE</span><div class="forge-vignette"></div><div class="fusion-orbit">${materials.map((c,i)=>`<div class="fusion-orbit-card" style="--i:${i}">${fusionArtCard(c)}</div>`).join('')}<div class="fusion-core"></div></div><div class="forge-impact"></div><p class="fusion-live" role="status">${tr('fusionAlign')}</p><div class="forge-progress"></div><span class="forge-caption">FIVE SPIRITS. ONE ASCENSION.</span><div class="fusion-outcome" hidden></div><button class="outline-btn fusion-close" hidden>${tr('fusionClose')}</button>`;
 document.body.append(layer);const close=layer.querySelector('.fusion-close');
 const stopFX=window.PrismFusionFX?.(layer,{success:result.success,reduced:reduced||!animate,duration:animate&&!reduced?4600:0})||(()=>{});
 const dismiss=()=>{stopFX();layer.remove();oldFocus?.focus();};close.onclick=dismiss;
 if(animate&&!reduced){window.prismFusionSound?.('charge');await new Promise(resolve=>setTimeout(resolve,2700));layer.querySelector('.fusion-live').textContent=tr('fusionConverge');window.prismFusionSound?.('converge');await new Promise(resolve=>setTimeout(resolve,1900));}
 layer.classList.add(result.success?'success':'failure');layer.querySelector('.fusion-live').textContent=tr(result.success?'fusionSuccess':'fusionFailure');
 const outcome=layer.querySelector('.fusion-outcome');outcome.hidden=false;outcome.innerHTML=(result.card?fusionArtCard(result.card,'fusion-result-card'):'<div class="fusion-failure-glyph">✦</div>')+`<p>${tr('fusionConsumed')}</p><small>${tr('fusionCollectible')}</small>`;
 close.hidden=false;close.focus();if(animate)window.prismFusionSound?.(result.success?'success':'failure');
 const escape=e=>{if(e.key==='Escape'){dismiss();layer.removeEventListener('keydown',escape);}if(e.key==='Tab'){e.preventDefault();close.focus();}};layer.addEventListener('keydown',escape);
}
document.addEventListener('DOMContentLoaded',()=>{const button=document.createElement('button');button.className='spirit-collection-link';button.dataset.copy='fusionTitle';button.textContent=tr('fusionTitle');button.onclick=()=>{openPanel('fusion');loadFusion();};document.querySelector('header nav').prepend(button);});
