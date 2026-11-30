const vaultStorage={mode:'local',getItem(key){try{const hash=location.hash.slice(1);if(hash.startsWith('save=')){this.mode='link';return decodeURIComponent(escape(atob(hash.slice(5))))}}catch{}try{return localStorage.getItem(key)}catch{this.mode='link';return null}},setItem(key,value){try{localStorage.setItem(key,value)}catch{this.mode='link'}if(this.mode==='link')history.replaceState(null,'','#save='+btoa(unescape(encodeURIComponent(value))))}};
const game=new VaultEngine.Game(vaultStorage);
const {CATALOG,ROOMS,FAMILIES}=VaultEngine;
const familyNames={};
const safeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let revealDone=false,toastTimer,animationEntering=true,currentPanel=null,panelOrigin;
const atlasIndex=c=>c.id==='vault-relic'?4:CATALOG.findIndex(x=>x.id===c.id);
const artStyle=c=>{if(c.id==='vault-relic')return `background-image:url('assets/wonderheart.png');background-size:cover;background-position:center`;const i=atlasIndex(c);return `background-image:url('assets/prismvia-atlas.png');background-size:300% 300%;background-position:${i%3*50}% ${Math.floor(i/3)*50}%`};
const familyLabel=c=>tr(c.id==='vault-relic'?'vault':c.family);
const rarityLabel=c=>tr(c.id==='vault-relic'?'vault':c.tier);
function notify(text){const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3600)}
function runAction(fn){try{fn();renderGame();}catch(e){notify(tr(ERROR_KEYS[e.message]||'claimError'))}}
function day(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function text(selector,value){const el=document.querySelector(selector);if(el)el.textContent=value}
function applyLanguage(){
 document.documentElement.lang=currentLang==='zh'?'zh-CN':currentLang;document.title='PRISMVIA · '+tr('chargeTitle');
 for(const k of [...FAMILIES,'vault'])familyNames[k]=tr(k);
 document.querySelector('.brand').setAttribute('aria-label','PRISMVIA');
 document.querySelector('.brand > span:last-child').innerHTML='PRISMVIA<small>COLLECT THE UNEXPECTED</small>';
 document.querySelectorAll('[data-panel]').forEach(el=>el.textContent=tr(el.dataset.panel==='rules'?'protocol':el.dataset.panel));
 text('.wallet','$PVIA / '+tr('freeDemo'));text('.intro .eyebrow',tr('season'));
 document.querySelector('.intro h2').innerHTML=safeText(tr('heroLine'))+'<br><em>'+safeText(tr('heroAccent'))+'</em>';
 text('.intro > p:not(.tiny)',tr('heroCopy'));text('.intro .tiny',tr('roomNote'));text('.panel-heading h3',tr('chargeTitle'));text('.panel-heading span',tr('personal'));text('.dial-value small','/ 100 '+tr('energy'));
 document.querySelector('.vault-copy').innerHTML=tr('chargeCopy');text('#vault-open',tr('wake'));text('.treasury-note','✦ '+tr('vaultReward'));
 document.querySelectorAll('.mini-metric > span').forEach((el,i)=>el.textContent=tr(i===0?'lifetime':'discovered'));
 text('.frequency label',tr('frequency'));document.querySelectorAll('[data-focus]').forEach(el=>el.textContent=({solar:'☼',tidal:'≈',void:'◇'}[el.dataset.focus])+' '+tr(el.dataset.focus));
 text('.reveal-wait',tr('reading'));text('.result-title',tr('resultTitle'));text('#keep-cards',tr('keep'));text('#salvage-cards',tr('salvage'));
 document.querySelector('.cost-hint').innerHTML='<b id="cost-text"></b><span class="guarantee-copy"> · '+safeText(tr('guarantee'))+'</span><br><span class="tear-hint">'+safeText(tr('tearHint'))+'</span>';
 text('.bottom-status .right',tr('footer'));text('.bottom-status > span:nth-child(2)','PRISMVIA / PLAYTEST');
 text('.pack .tag',tr('seal'));document.querySelectorAll('.pack .mark').forEach(el=>el.textContent='prismvia');text('.pack .foot.l',tr('packFoot'));text('.pack .foot.r',tr('fiveCards'));
 text('.blurb',tr('guarantee'));document.querySelector('.sr').textContent='PRISMVIA · '+tr('collectionTitle');document.querySelector('nav').setAttribute('aria-label',({en:'Main navigation',zh:'主导航',ja:'メインナビゲーション',ko:'주 메뉴'})[currentLang]);document.getElementById('toast').classList.remove('show');if(game.s.pending)text('#live',game.s.pending.ids.map(cardName).join(', ')+'. '+tr('resultTitle'));
 document.getElementById('hit').setAttribute('aria-label',tr('packLabel'));document.getElementById('close-panel').setAttribute('aria-label',tr('close'));
 document.getElementById('mute').setAttribute('aria-label',tr(document.getElementById('mute').getAttribute('aria-pressed')==='true'?'unmute':'mute'));
 document.getElementById('again').textContent=tr('continue');
 document.querySelectorAll('[data-room]').forEach(el=>el.querySelector('b').textContent=tr('room'+el.dataset.room));
 const picker=document.getElementById('language');if(picker)picker.value=currentLang;
 document.querySelectorAll('.card[data-card-id]').forEach(el=>{const c=CATALOG.find(c=>c.id===el.dataset.cardId);if(!c)return;el.querySelector('.name').textContent=cardName(c.id);el.querySelector('.type').textContent=familyLabel(c);el.querySelector('.rar').textContent=c.mark+' '+rarityLabel(c);el.setAttribute('aria-label',cardName(c.id)+', '+rarityLabel(c))});
 renderGame();if(currentPanel)showPanel(currentPanel);
}
function renderGame(){
 const s=game.s;document.getElementById('keys').textContent=s.keys;document.getElementById('shards').textContent=s.shards;
 document.getElementById('charge').textContent=s.charge;document.getElementById('charge-ring').style.strokeDashoffset=408.4*(1-Math.min(1,s.charge/100));
 document.getElementById('contributed').textContent=s.contributed;document.getElementById('archive-count').textContent=Object.keys(s.owned).filter(k=>s.owned[k]>0).length+' / 10';
 document.getElementById('vault-open').disabled=s.charge<100||!!s.pending;
 document.getElementById('supply').disabled=s.supplyDate===day()||!!s.pending;text('#supply',tr(s.supplyDate===day()?'dailyClaimed':'daily'));
 text('#cost-text',tr('keys',{n:ROOMS[s.room].cost}));text('#stage-label',s.pending?tr('stagePending'):tr('stageReady',{n:'0'+(s.room+1),room:['DAYBREAK','MOONTIDE','AFTERGLOW'][s.room]}));
 document.getElementById('open-trigger').disabled=(s.keys<ROOMS[s.room].cost&&!s.pending)||animationEntering;text('#open-trigger',s.pending?tr('resume'):tr('open',{room:tr('room'+s.room)}));
 document.querySelectorAll('[data-room]').forEach(el=>{const i=Number(el.dataset.room);el.classList.toggle('selected',i===s.room);el.disabled=!!s.pending||s.contributed<ROOMS[i].unlock;el.querySelector('.cost').textContent=tr(s.contributed<ROOMS[i].unlock?'needEnergy':'keys',{n:s.contributed<ROOMS[i].unlock?ROOMS[i].unlock:ROOMS[i].cost});el.querySelector('small').textContent=['DAYBREAK','MOONTIDE','AFTERGLOW'][i]});
 document.querySelectorAll('[data-focus]').forEach(el=>{el.classList.toggle('selected',el.dataset.focus===s.focus);el.disabled=!!s.pending});
 text('#storage-note',tr(game.storageOK?(vaultStorage.mode==='link'?'linkSave':'local'):'noSave'));
 if(s.pending){const p=game.preview();text('#result-copy',tr('resultCopy',{n:p.duplicates,v:p.value}))}
}
function showPanel(type){
 currentPanel=type;const modal=document.getElementById('overlay');let title='',content='';
 if(type==='collection'){
 title=tr('collectionTitle');const n=Object.keys(game.s.owned).filter(k=>game.s.owned[k]>0).length;
 content='<p class="modal-sub">'+tr('collectionCopy',{n})+'<br>'+tr('collectionHint')+'</p><div class="collection-grid">'+CATALOG.map(c=>'<div class="collection-card '+(game.s.owned[c.id]?'':'locked')+'"><div class="collection-art '+(c.id==='vault-relic'?'exclusive-art':'')+'" style="'+artStyle(c)+'" role="img" aria-label="'+safeText(cardName(c.id))+'"></div><b>'+safeText(cardName(c.id))+'</b><small>'+safeText(familyLabel(c))+' · '+safeText(rarityLabel(c))+'</small><div class="qty">'+(game.s.owned[c.id]?'× '+game.s.owned[c.id]:tr('undiscovered'))+'</div></div>').join('')+'</div><div class="modal-actions"><button class="gold-btn" id="recycle">'+tr('recycleAll')+'</button><button class="outline-btn" id="craft">'+tr('craft')+'</button></div>';
 }else if(type==='missions'){
 title=tr('questsTitle');content='<p class="modal-sub">'+tr('questsCopy')+'</p>'+game.missions().map(m=>'<div class="mission"><div><h3>'+tr(m.id+'Title')+'</h3><p>'+tr(m.id+'Detail')+' · '+tr('rewardKeys',{n:m.reward})+'</p></div><button class="outline-btn" data-claim="'+m.id+'" '+(!m.ready||game.s.claimed.includes(m.id)||game.s.pending?'disabled':'')+'>'+tr(game.s.claimed.includes(m.id)?'claimed':m.ready?'claim':'inProgress')+'</button></div>').join('');
 }else if(type==='rules'){
 title=tr('rulesTitle');content='<p class="modal-sub">'+tr('rulesIntro')+'</p><div class="rules-grid">'+[1,2,3,4].map(i=>'<div class="rule-box"><h3>'+tr('rule'+i+'Title')+'</h3><p>'+tr('rule'+i)+'</p></div>').join('')+'<div class="rule-box wide"><h3>'+tr('oddsTitle')+'</h3><table class="odds-table"><tr><th>'+tr('vaultColumn')+'</th><th>'+tr('firstFour')+'</th><th>'+tr('lastCard')+'</th></tr>'+ROOMS.map((r,i)=>'<tr><td>'+tr('room'+i)+' · '+tr('keys',{n:r.cost})+'</td><td>'+r.odds.map(n=>Math.round(n*100)+'%').join(' / ')+'</td><td>'+r.last.map(n=>Math.round(n*100)+'%').join(' / ')+'</td></tr>').join('')+'</table><p>'+tr('oddsNote')+'</p></div></div><p class="alert-line">'+tr('tokenNote')+'</p><div class="modal-actions"><button class="outline-btn" id="reset-game">'+tr('restart')+'</button></div>';
 }else if(type==='history'){
 title=tr('historyTitle');content='<p class="modal-sub">'+tr('historyHint')+'</p>'+(game.s.history.length?game.s.history.map(line=>'<div class="log-item">'+safeText(localizeLog(line))+'</div>').join(''):'<p class="modal-sub">'+tr('historyEmpty')+'</p>')+'<div class="modal-actions" style="margin-top:24px"><button class="outline-btn" id="reset-game">'+tr('restart')+'</button></div>';
 }else if(type==='vault'){
 title=tr('victoryTitle');content='<div class="victory"><div class="eyebrow">PRISMVIA / WONDER UNLOCKED</div><div class="victory-art" style="'+artStyle(CATALOG[9])+'"></div><h3>'+cardName('vault-relic')+'</h3><p>'+tr('victoryCopy')+'</p><button class="gold-btn" data-close>'+tr('continue')+'</button></div>';
 }else if(type==='reset'){
 title=tr('resetTitle');content='<p class="modal-sub">'+tr('resetCopy')+'</p><div class="modal-actions"><button class="gold-btn" id="confirm-reset">'+tr('confirmReset')+'</button><button class="outline-btn" data-close>'+tr('cancelReset')+'</button></div>';
 }
 text('#modal-title',title);document.getElementById('modal-content').innerHTML=content;modal.hidden=false;document.getElementById('close-panel').focus();
 document.getElementById('recycle')?.addEventListener('click',()=>runAction(()=>{const n=game.recycle();notify(tr('recycleToast',{n}));showPanel(type)}));
 document.getElementById('craft')?.addEventListener('click',()=>runAction(()=>{game.craft();notify(tr('keyToast'));showPanel(type)}));
 document.querySelectorAll('[data-claim]').forEach(el=>el.onclick=()=>runAction(()=>{game.claim(el.dataset.claim);notify(tr('claimToast'));showPanel(type)}));
 document.querySelectorAll('[data-close]').forEach(el=>el.onclick=closePanel);
 document.getElementById('reset-game')?.addEventListener('click',()=>showPanel('reset'));
 document.getElementById('confirm-reset')?.addEventListener('click',()=>{game.reset();location.reload()});
}
function closePanel(){document.getElementById('overlay').hidden=true;currentPanel=null;panelOrigin?.focus()}
document.addEventListener('DOMContentLoaded',()=>{
 document.querySelector('.brand').onclick=e=>e.preventDefault();
 document.querySelectorAll('[data-panel]').forEach(el=>el.onclick=()=>{panelOrigin=el;showPanel(el.dataset.panel)});
 document.querySelectorAll('[data-room]').forEach(el=>el.onclick=()=>runAction(()=>{game.select(Number(el.dataset.room));window.vaultUI.restyle();notify(tr('roomToast',{room:tr('room'+game.s.room)}))}));
 document.querySelectorAll('[data-focus]').forEach(el=>el.onclick=()=>runAction(()=>game.focus(el.dataset.focus)));
 document.getElementById('close-panel').onclick=closePanel;
 document.getElementById('overlay').onclick=e=>{if(e.target.id==='overlay')closePanel()};
 document.addEventListener('keydown',e=>{const overlay=document.getElementById('overlay');if(overlay.hidden)return;if(e.key==='Escape')closePanel();if(e.key==='Tab'){const all=[...overlay.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')];const first=all[0],last=all.at(-1);if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}}});
 document.getElementById('mute').addEventListener('click',()=>document.getElementById('mute').setAttribute('aria-label',tr(document.getElementById('mute').getAttribute('aria-pressed')==='true'?'unmute':'mute')));
 document.getElementById('open-trigger').onclick=()=>document.getElementById('hit').click();
 document.getElementById('vault-open').onclick=()=>runAction(()=>{game.vault();showPanel('vault')});
 document.getElementById('supply').onclick=()=>runAction(()=>{game.supply(day());notify(tr('supplyToast'))});
 for(const [id,salvage]of [['keep-cards',false],['salvage-cards',true]])document.getElementById(id).onclick=()=>runAction(()=>{game.settle(salvage);document.body.classList.remove('revealing');document.getElementById('result-bar').classList.remove('ready');revealDone=false;document.getElementById('again').click();notify(tr(game.missions().some(m=>m.ready&&!game.s.claimed.includes(m.id))?'questToast':'settleToast'))});
 const picker=document.createElement('select');picker.id='language';picker.className='language-picker';picker.setAttribute('aria-label','Language / 语言 / 言語 / 언어');picker.innerHTML='<option value="en">EN</option><option value="zh">中文</option><option value="ja">日本語</option><option value="ko">한국어</option>';document.querySelector('.topbar').append(picker);picker.value=currentLang;
 picker.onchange=()=>{currentLang=picker.value;try{localStorage.setItem('prismvia-language',currentLang)}catch{}const url=new URL(location.href);url.searchParams.set('lang',currentLang);history.replaceState(null,'',url);applyLanguage()};
 applyLanguage();if(game.s.pending)notify(tr('pendingToast'));
});
window.vaultUI={
 entering(){animationEntering=true;renderGame()},idle(){animationEntering=false;renderGame()},
 prepare(){const draw=game.open().map(displayCard);document.body.classList.add('revealing');renderGame();return draw},
 ready(){if(revealDone)return;revealDone=true;const p=game.preview();text('#result-copy',tr('resultCopy',{n:p.duplicates,v:p.value}));document.getElementById('result-bar').classList.add('ready')},
 restyle(){document.getElementById('pack').style.setProperty('--pack',['#cbbcf5','#b1dbe9','#e2c8ef'][game.s.room]);text('.series',['DAYBREAK','MOONTIDE','AFTERGLOW'][game.s.room])},
 error(e){notify(tr(ERROR_KEYS[e.message]||'claimError'));renderGame()}
};
