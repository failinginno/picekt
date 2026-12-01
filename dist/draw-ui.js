// Current draw presentation adapter. Supersedes the finite-round UI; existing wallet flows remain shared.
let drawCount=1,collectionLimit=24;
const hiddenPreviewCards=()=>game.s.cards.some(card=>!card.revealed);
const packCards=()=>game.s.pending?.cardIds.map(id=>game.s.cards.find(card=>card.id===id))||[];
function publicVisual(card){
 if(!card.revealed)return {id:card.id,tier:'mystery',name:tr('mystery'),label:'?',family:'bnb',art:'sparkle',no:String(card.id).padStart(3,'0'),mark:'◇'};
 return {...card,name:NAMES[card.artIndex][LANGS.indexOf(lang)],label:tr(PreviewEngine.TIERS[card.tier]),tier:PreviewEngine.TIERS[card.tier],family:'bnb',art:'sparkle',no:String(card.id).padStart(3,'0'),mark:['●','◇','◆','✦','★'][card.tier]};
}
render=function(){
 document.documentElement.lang=lang==='zh'?'zh-CN':lang;document.title='AURIPACT · BNB Buddies';document.body.dataset.mode=mode;
 document.querySelectorAll('[data-copy]').forEach(el=>{if(el.dataset.copy==='hero')el.innerHTML=tr('hero');else el.textContent=tr(el.dataset.copy);});
 document.querySelectorAll('button[data-mode]').forEach(btn=>{btn.classList.toggle('selected',btn.dataset.mode===mode);btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));btn.disabled=busy||document.body.classList.contains('revealing');});
 const count=game.s.pending?.count||drawCount,hidden=mode==='preview'&&hiddenPreviewCards(),s=currentState();
 document.querySelectorAll('[data-draw-count]').forEach(btn=>{btn.classList.toggle('selected',Number(btn.dataset.drawCount)===count);btn.setAttribute('aria-pressed',String(Number(btn.dataset.drawCount)===count));btn.disabled=busy||!!game.s.pending||mode!=='preview';});
 setText('mode-note',tr(mode==='preview'?'previewNote':'chainNote'));setText('vault-label',tr(mode==='preview'?'previewNote':client.configured()?'chainNote':'notDeployed'));
 setText('wallet-button',walletInfo?.account?short(walletInfo.account):tr('connect'));$id('wallet-button').classList.toggle('connected',!!walletInfo?.account);
 setText('treasury',s?money(s.balance)+' BNB':'— BNB');setText('reserved',s&&!hidden?money(s.reserved)+' BNB':'—');setText('pool',s&&!hidden?money(s.free)+' BNB':'—');
 setText('vault-status',s?statusLabel(s):tr('notDeployed'));setText('day','SERIES 01 / GOLDEN COMPANIONS');
 const reason=mode==='preview'?game.reason(count):'liveDrawUnavailable';
 $id('open-trigger').disabled=animationEntering||busy||!!reason;setText('open-trigger',tr(mode==='onchain'?'liveSoon':game.s.pending?'resume':'open'));
 setText('eligibility-hint',tr(mode==='preview'?(reason||'freePreview'):'liveDrawUnavailable'));setText('cost-hint',tr(mode==='preview'?'noRealTransfer':'liveDrawUnavailable'));
 $id('hit').setAttribute('aria-label',tr('open'));$id('hit').setAttribute('aria-disabled',String(!!reason||busy));$id('language').value=lang;
 setText('choice-title',tr('chooseTitle'));setText('choice-hint',tr('chooseHint'));
 const cards=packCards(),unrevealed=cards.some(card=>!card.revealed),owed=cards.filter(card=>!card.redeemed);
 setText('card-reward',unrevealed?'— BNB':money(owed.reduce((sum,card)=>sum+card.amount,0))+' BNB');
 $id('redeem-current').disabled=busy||!selectionReady||unrevealed||!owed.length;$id('keep-card').disabled=busy;
 $id('reveal-all').hidden=!unrevealed;$id('reveal-all').disabled=busy||!selectionReady;
 setText('round-status',tr('rounds'));
 document.querySelector('.pack .tag').textContent='TEAR TO DISCOVER →';document.querySelectorAll('.pack .mark').forEach(el=>el.textContent='buddies');
 document.querySelector('.pack .foot.l').textContent='GOLDEN COMPANIONS';document.querySelector('.pack .foot.r').textContent=count+' CARD'+(count===1?'':'S')+' / '+(count*100)+'K';
 document.querySelector('.pack .blurb').textContent='Your discovery is sealed inside.';document.querySelector('.series').textContent='SERIES 01';
 $id('tx-banner').hidden=!busy;setText('tx-progress',txStage);
 for(const el of document.querySelectorAll('.scene .card')){
  const card=game.s.cards.find(card=>String(card.id)===el.dataset.cardId);if(!card)continue;
  const publicCard=publicVisual(card);
  if(card.revealed&&el.classList.contains('mystery'))window.prismPresentationReveal?.(card.id,publicCard);
  el.querySelector('.name').textContent=publicCard.name;el.querySelector('.rar').textContent=publicCard.label;
  el.setAttribute('aria-label',publicCard.name+' #'+card.id+(card.revealed?'':' · '+tr('revealCard')));
 }
 if(panel)renderPanel();
};
const originalVaultHTML=vaultHTML;
vaultHTML=function(){return mode==='preview'&&hiddenPreviewCards()?`<p class="modal-sub">${tr('hiddenAccounting')}</p><button class="gold-btn" data-open-panel="cards">${tr('cards')}</button>`:originalVaultHTML();};
roundsHTML=function(){
 const hidden=hiddenPreviewCards();
 return `<div class="round-heading"><span class="status-pill">${tr('noRounds')}</span><strong>${mode==='preview'&&!hidden?money(game.free())+' BNB':'— BNB'}</strong><small>${tr('initialBudget')}</small></div><p class="modal-sub">${tr('dynamicInfo')}</p><div class="round-table-wrap"><table class="round-table"><thead><tr><th>${tr('cardGrade')}</th><th>${tr('baseOdds')}</th><th>${tr('vaultShare')}</th></tr></thead><tbody>${PreviewEngine.TIERS.map((tier,i)=>`<tr><td><span class="tier-dot ${tier}"></span>${tr(tier)}</td><td>${PreviewEngine.WEIGHTS[i]/10000}%</td><td>${(PreviewEngine.RATE_PPM[i]/10000).toFixed(3)}%</td></tr>`).join('')}</tbody></table></div><p class="fineprint">${tr('ratesNote')}</p><p class="fineprint">${tr('tokenNotConnected')}</p>`;
};
roundAdminHTML=function(){return `<section class="round-admin"><div class="section-heading"><h3>${tr('noRounds')}</h3><button class="outline-btn" data-open-panel="rounds">${tr('rounds')}</button></div><p class="fineprint">${tr('dynamicInfo')}</p><div class="metric-grid"><div><span>${tr('previewTokens')}</span><b>${game.s.tokenBalance.toLocaleString('en-US')}</b></div><div><span>${tr('consumedTokens')}</span><b>${game.s.tokensPaid.toLocaleString('en-US')}</b></div></div><p class="fineprint">${tr('paymentInfo')}</p><p>${tr('feeRecipient')}: <span class="full-address">${esc(game.s.feeRecipient||config.paymentRecipient||tr('unsetRecipient'))}</span></p><p class="fineprint">${tr('feeBalance')}: ${game.s.feeBalance.toLocaleString('en-US')}</p><form id="fee-form" class="admin-form"><label for="fee-recipient">${tr('feeRecipient')}</label><input id="fee-recipient" name="recipient" placeholder="0x…" pattern="0x[0-9a-fA-F]{40}" required><button class="outline-btn">${tr('setRecipient')}</button></form><button class="outline-btn" data-demo="tokens">${tr('addTokens')}</button></section>`;};
collectionHTML=function(){
 const all=mode==='preview'?game.s.cards:[...liveCards.values()],filtered=all.filter(c=>!c.fusionUsed&&!c.collectibleOnly).filter(c=>filter==='all'||(filter==='redeemed'?c.redeemed:!c.redeemed)),shown=filtered.slice(0,collectionLimit);
 const lookup=mode==='onchain'&&vaultEntries().length?`<form id="lookup-form" class="lookup-form"><label for="reward-id">${tr('rewardId')}</label><input id="reward-id" name="rewardId" pattern="0x[0-9a-fA-F]{64}" placeholder="0x…" required><label for="reward-vault">${tr('originalVault')}</label><select id="reward-vault" name="vaultAddress">${vaultEntries().map(v=>`<option value="${esc(v.address)}">${esc(v.address)}</option>`).join('')}</select><button class="outline-btn">${tr('lookup')}</button></form>`:'';
 return `<div class="collection-toolbar"><div class="filter-tabs">${['all','claimable','redeemed'].map(key=>`<button data-filter="${key}" class="${key===filter?'selected':''}">${tr(key)} <small>${all.filter(c=>key==='all'||(key==='redeemed'?c.redeemed:!c.redeemed)).length}</small></button>`).join('')}</div><button class="icon-button" data-refresh aria-label="${tr('refresh')}">↻</button></div><p class="fineprint">${tr(mode==='preview'?'previewNote':'chainNote')}</p><div class="buddy-collection">${shown.map(card=>{
  const live=card.source==='chain',hidden=!live&&!card.revealed,tier=hidden?'mystery':Number.isInteger(card.tier)?PreviewEngine.TIERS[card.tier]:'common',key=live?cardKey(card):card.id;
  return `<article class="collection-item ${tier}"><div class="buddy-art ${hidden||!Number.isInteger(card.artIndex)?'registered-art':''}" ${hidden||!Number.isInteger(card.artIndex)?'':`style="${artStyle(card)}"`}>${hidden||!Number.isInteger(card.artIndex)?'<span>◈</span>':''}${!hidden?`<span class="rarity-chip ${tier}">${tr(live&&!Number.isInteger(card.artIndex)?'chainReward':tier)}</span>`:''}</div><h3>${hidden?tr('mystery'):Number.isInteger(card.artIndex)?NAMES[card.artIndex][LANGS.indexOf(lang)]:tr('chainReward')}</h3><b>${hidden?'—':money(card.amount)} BNB</b><p class="card-status">${hidden?tr('mystery'):tr(card.redeemed?'redeemed':'claimable')}</p>${live?`<p class="reward-id">${esc(short(card.id))}</p><p class="fineprint">${tr('originalVault')}: ${addressHTML(card.vaultAddress)}</p>`:''}<button class="gold-btn" ${hidden?'data-reveal':'data-redeem'}="${esc(key)}" ${card.redeemed||busy?'disabled':''}>${tr(hidden?'revealCard':card.redeemed?'redeemed':live?'redeem':'singleDemoRedeem')}</button></article>`;
 }).join('')}</div>${!shown.length?`<div class="empty-state"><span>◇</span><p>${tr(mode==='preview'?'empty':'emptyChain')}</p></div>`:''}${filtered.length>shown.length?`<button class="outline-btn" data-more-cards>${tr('moreCards')}</button>`:''}${lookup}${mode==='onchain'&&client.configured()?`<button class="outline-btn" data-older>${tr('loadOlder')}</button>`:''}`;
};
const originalActivityHTML=activityHTML;
activityHTML=function(){return mode==='preview'&&hiddenPreviewCards()?`<p class="modal-sub">${tr('hiddenAccounting')}</p>`:originalActivityHTML();};
const originalBindPanel=bindPanel;
bindPanel=function(){
 originalBindPanel();
 document.querySelectorAll('[data-reveal]').forEach(btn=>btn.onclick=()=>action(()=>game.reveal(Number(btn.dataset.reveal))));
 document.querySelectorAll('[data-more-cards]').forEach(btn=>btn.onclick=()=>{collectionLimit+=24;renderPanel();});
 if($id('fee-form'))formHandlers.set('fee-form',data=>{const address=String(data.get('recipient'));try{client.address(address);confirmAction(tr('setRecipient'),address+'\n'+tr('paymentInfo'),()=>action(()=>game.setFeeRecipient(address)));}catch(error){notify(errorText(error));}});
};
window.vaultUI={
 entering(){animationEntering=true;render();},idle(){animationEntering=false;render();},
 prepare(){if(mode!=='preview')throw Error('liveDrawUnavailable');const cards=game.draw(drawCount);selectionReady=false;document.body.classList.add('revealing');render();return cards.map(publicVisual);},
 ready(){selectionReady=true;$id('result-bar').classList.add('ready');document.querySelectorAll('.scene .card').forEach(el=>el.setAttribute('role','button'));render();},
 pick(id){if(!selectionReady)return;const card=game.s.cards.find(c=>String(c.id)===String(id));if(!card)return;if(!card.revealed)action(()=>game.reveal(card.id));else{filter='all';openPanel('cards');}},
 error(error){notify(errorText(error));render();}
};
document.addEventListener('DOMContentLoaded',()=>{
 document.querySelectorAll('[data-draw-count]').forEach(btn=>btn.onclick=()=>{if(!game.s.pending){drawCount=Number(btn.dataset.drawCount);render();}});
 $id('reveal-all').onclick=()=>action(()=>game.revealAll());
 render();
});
