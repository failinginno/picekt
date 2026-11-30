// Trusted server draw adapter. Secrets, random rolls and unrevealed results stay off the client.
Object.assign(COPY,{
 paidOpen:['Pay & open','支付并抽卡','支払って開く','결제 후 열기'],
 paidReady:['100K tokens per card. Server draws; BNB is reserved before reveal.','每张消耗 100K 代币，服务端抽卡，BNB 预留后翻牌。','1枚100Kトークン。サーバー抽選後、BNBを確保して公開。','카드당 100K 토큰. 서버 추첨 후 BNB 확보 시 공개.'],
 paidDisabled:['Paid draws are not configured. Preview is available.','付费抽卡尚未配置，可先试玩。','有料抽選は未設定です。プレビューをご利用ください。','유료 추첨이 설정되지 않았습니다. 미리보기를 이용하세요.'],
 recoverPayment:['Recover / retry payment','找回／重试付款订单','支払いを復元・再試行','결제 복구 / 재시도'],
 noSecondPayment:['Keep your transaction hash. If settlement is pending, retry the same order; do not pay again.','请保留交易哈希。结算未完成时重试原订单，不要再次付款。','取引ハッシュを保管し、未完了時は同じ注文を再試行してください。二重払い不要。','거래 해시를 보관하세요. 처리 중이면 같은 주문을 재시도하고 다시 결제하지 마세요.'],
 serverTrust:['Randomness is operated by PRISMVIA, without VRF. On-chain reward amounts are public before animation.','随机抽卡由项目后端运行，未使用 VRF。链上奖励金额可在动画前公开查询。','抽選は運営サーバーが実行し、VRFは使用しません。オンチェーン報酬額は演出前に公開されます。','운영 서버가 추첨하며 VRF를 사용하지 않습니다. 온체인 보상액은 애니메이션 전에도 공개됩니다.'],
 orderHistory:['My draw orders','我的抽卡订单','抽選注文','추첨 주문'],loadOrders:['Sync wallet orders','同步钱包订单','注文を同期','지갑 주문 동기화'],
 openOrder:['Open these cards','展开这包卡片','このカードを開く','이 카드 열기'],retryOrder:['Retry original order','重试原订单','同じ注文を再試行','기존 주문 재시도'],
 awaiting:['Awaiting payment','等待付款','支払い待ち','결제 대기'],paid:['Payment confirmed','付款已确认','支払い確認済み','결제 확인됨'],reserving:['Reserving rewards','正在预留奖励','報酬確保中','보상 확보 중'],ready:['Cards ready','卡片已就绪','カード準備完了','카드 준비 완료'],
 paymentHash:['Payment transaction hash','付款交易哈希','支払い取引ハッシュ','결제 거래 해시'],earlierOrders:['Earlier orders','更早订单','以前の注文','이전 주문'],
 launchDisabled:['Paid launch is closed. Preview and existing claims remain available.','付费抽卡暂未开放，试玩及已登记奖励领取仍可使用。','有料抽選は停止中です。プレビューと既存報酬の受取は利用できます。','유료 추첨이 닫혀 있습니다. 미리보기와 기존 보상 청구는 가능합니다.'],
 backendNotDeployed:['Preview website. Paid draw service is not deployed yet.','当前为预览网站，付费抽卡后端尚未部署。','プレビューサイトです。有料抽選サーバーは未公開です。','미리보기 사이트입니다. 유료 추첨 서버는 아직 배포되지 않았습니다.'],
 issuerNotConfigured:['Draw server is awaiting signing configuration.','抽卡服务等待签名配置。','抽選サーバーの署名設定待ちです。','추첨 서버 서명 설정 대기 중입니다.'],
 tokenPending:['Token launch is pending. No payment is accepted.','代币尚未发布，暂不接受抽卡付款。','トークン公開待ちです。支払いは受け付けていません。','토큰 출시 대기 중이며 결제를 받지 않습니다.'],
 vaultEmpty:['The vault needs BNB before paid draws can open.','金库需要有 BNB 后才能开放付费抽卡。','有料抽選には金庫へのBNB入金が必要です。','유료 추첨을 열려면 금고에 BNB가 필요합니다.'],
 vaultConnect:['Mainnet vault deployed · connect wallet to view balances','主网金库已部署 · 连接钱包查看余额','主網金庫は公開済み・残高確認にはウォレットを接続','메인넷 금고 배포됨 · 잔액은 지갑 연결 후 확인'],
 vaultPaused:['New rewards are paused. Existing rewards can still be claimed.','新发奖已暂停，已登记奖励仍可领取。','新規報酬は停止中です。既存報酬は受取可能です。','새 보상은 일시 중지되었으며 기존 보상은 청구 가능합니다.'],
 vaultRetired:['This vault is retired. Existing rewards remain claimable.','此金库已退休，旧奖励仍可领取。','この金庫は引退済みです。既存報酬は受取可能です。','이 금고는 종료되었으며 기존 보상은 청구 가능합니다.'],
 settlementPending:['A payment is settling. Retry the original order; do not pay again.','有订单正在结算，请重试原订单，不要重复付款。','決済処理中です。同じ注文を再試行し、再支払いしないでください。','결제 처리 중입니다. 기존 주문을 재시도하고 다시 결제하지 마세요.'],
 issuerGasEmpty:['Draw settlement is temporarily unavailable. No new payment is accepted.','发奖服务暂不可用，暂停接受新付款。','抽選処理は一時利用できません。新規支払いは停止中です。','추첨 처리가 일시 불가하며 새 결제는 받지 않습니다.']
});
let paidConfig=null,paidSession=null,paidPack=null,paidAccount=null,paidOrders=[],hasMoreOrders=false;
const paidBase=()=>config.drawApiUrl?.replace(/\/$/,'');
const paidVisual=card=>({...publicVisual(card),no:short(card.id)});
async function paidAPI(path,body){const response=await fetch(paidBase()+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(paidSession?{Authorization:'Bearer '+paidSession}: {})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',signal:AbortSignal.timeout(120000)});const result=await response.json();if(!response.ok){if(response.status===401)paidSession=null;throw Object.assign(Error(result.error||'Draw service unavailable'),{status:response.status});}return result;}
async function paidLogin(){const info=await client.requireContext();if(paidAccount!==info.account){paidSession=null;paidPack=null;paidOrders=[];hasMoreOrders=false;paidAccount=info.account;}
 if(!paidSession){const challenge=await paidAPI('/api/challenge',{address:info.account});const signer=await client.provider.getSigner();const signature=await signer.signMessage(challenge.message);const auth=await paidAPI('/api/login',{nonce:challenge.nonce,signature});paidSession=auth.token;}
 return info;
}
function paidSave(order){try{localStorage.setItem('prismvia.payment.'+paidAccount,JSON.stringify({id:order.id,tx:order.tx}));}catch{}}
async function paidLoad(order){paidPack={...order,cards:[]};for(const stub of order.cards||[]){paidPack.cards.push({...stub,source:'chain',revealed:false});}return paidPack;}
const previousRender=render;
render=function(){previousRender();if(mode!=='onchain')return;
 const accountMatches=paidAccount===walletInfo?.account,pack=accountMatches?paidPack:null;
 document.querySelector('.pack .foot.r').textContent=(pack?.count||drawCount)+' CARD'+((pack?.count||drawCount)===1?'':'S')+' / '+((pack?.count||drawCount)*100)+'K';
 const enabled=!!paidConfig?.enabled&&walletInfo?.correctChain&&!!walletInfo?.account;
 setText('eligibility-hint',tr(enabled?'paidReady':paidConfig?.reason&&COPY[paidConfig.reason]?paidConfig.reason:'paidDisabled'));setText('cost-hint',tr('serverTrust'));
 if(!vaultState&&client.configured())setText('vault-status',tr('vaultConnect'));
 $id('open-trigger').disabled=animationEntering||busy||!(enabled||pack?.status==='ready');setText('open-trigger',tr(pack?.status==='ready'?'resume':'paidOpen'));
 $id('hit').setAttribute('aria-disabled',String(busy||!(enabled||pack?.status==='ready')));
 document.querySelectorAll('[data-draw-count]').forEach(btn=>{btn.disabled=busy||!!pack;btn.classList.toggle('selected',Number(btn.dataset.drawCount)===(pack?.count||drawCount));});
 const cards=pack?.cards||[],hidden=cards.some(c=>!c.revealed),owed=cards.filter(c=>c.revealed&&!c.redeemed);
 setText('card-reward',hidden?'— BNB':money(owed.reduce((n,c)=>n+BigInt(c.amount),0n))+' BNB');
 $id('reveal-all').hidden=!hidden;$id('redeem-current').disabled=busy||hidden||!owed.length||!selectionReady;setText('redeem-current',tr('redeem'));
 for(const el of document.querySelectorAll('.scene .card')){const c=cards.find(c=>c.id===el.dataset.cardId);if(c?.revealed&&el.classList.contains('mystery'))window.prismPresentationReveal?.(c.id,paidVisual(c));}
};
async function paidRun(fn){if(busy)return;busy=true;txStage=tr('txConfirm');render();try{return await fn();}catch(e){notify(errorText(e));}finally{busy=false;render();}}
async function paidReveal(id){if(!paidPack)return;const c=await paidAPI('/api/orders/'+paidPack.id+'/reveal',{cardId:id});if(c.id!==id||c.chainId!==config.chainId||c.vaultAddress?.toLowerCase()!==config.vaultAddress.toLowerCase())throw Error('Reward deployment mismatch');const chain=await client.reward(id,config.vaultAddress);const card={...c,...chain,revealed:true};paidPack.cards[paidPack.cards.findIndex(c=>c.id===id)]=card;liveCards.set(cardKey(card),card);render();}
function paidValidate(c){return c.chainId===config.chainId&&c.vault?.toLowerCase()===config.vaultAddress.toLowerCase()&&c.token?.toLowerCase()===config.tokenAddress.toLowerCase()&&c.recipient?.toLowerCase()===config.paymentRecipient.toLowerCase();}
async function paidStatus(){if(!paidBase())return;try{const c=await paidAPI('/api/config');paidConfig=paidValidate(c)?c:null;}catch{paidConfig=null;}render();}
async function paidOpen(){if(!paidBase()||!paidConfig)throw Error(tr('paidDisabled'));await paidLogin();if(paidPack?.status==='ready')return paidPack;let order;
 const orders=await paidAPI('/api/orders');let saved;try{saved=JSON.parse(localStorage.getItem('prismvia.payment.'+paidAccount)||'null');}catch{}
 if(saved?.id)try{order=await paidAPI('/api/orders/'+saved.id);}catch{}
 order=order||orders.find(o=>o.status!=='ready'&&(o.tx||o.expires>Date.now()));
 if(!order)order=await paidAPI('/api/orders',{count:drawCount});paidSave({...order,tx:order.tx||saved?.tx});
 if(order.status!=='ready'){
  let hash=order.tx||(saved?.id===order.id?saved.tx:null);
  if(!hash){if(order.expires<Date.now())throw Error(tr('noSecondPayment'));await paidStatus();if(!paidConfig?.enabled)throw Error(tr(paidConfig?.reason&&COPY[paidConfig.reason]?paidConfig.reason:'paidDisabled'));
   const info=await client.requireContext();if(info.account!==paidAccount)throw Error('Wallet changed');
   // The API deployment must match this site's configured network and vault before any payment.
   if(!paidValidate(paidConfig))throw Error('Draw service deployment mismatch');
   if(order.count!==drawCount){drawCount=order.count;render();throw Error(tr('noSecondPayment')+' '+order.count+' × 100K');}
   const signer=await client.provider.getSigner();const token=new ethers.Contract(paidConfig.token,['function transfer(address,uint256) returns(bool)'],signer);
   const tx=await token.transfer(paidConfig.recipient,ethers.parseUnits(String(order.count*100000),paidConfig.decimals));hash=tx.hash;paidSave({...order,tx:hash});
   txStage=tr('txPending');render();try{await tx.wait(paidConfig.confirmations);}catch(e){if(e.code!=='TRANSACTION_REPLACED'||e.cancelled||e.receipt?.status!==1)throw e;hash=e.replacement.hash;paidSave({...order,tx:hash});}
  }
  order=await paidAPI('/api/orders/'+order.id+'/submit',{tx:hash});
 }
 if((await client.requireContext()).account!==paidAccount)throw Error('Wallet changed; recover the order with the original wallet');return paidLoad(order);
}
const previewPresentation=window.vaultUI;
window.vaultUI={...previewPresentation,
 async prepare(){if(mode==='preview')return previewPresentation.prepare();if(busy)throw Error('Request pending');let pack;await paidRun(async()=>{pack=await paidOpen();});if(!pack||pack.status!=='ready')throw Error(tr('noSecondPayment'));selectionReady=false;document.body.classList.add('revealing');return pack.cards.map(paidVisual);},
 pick(id){if(mode==='preview')return previewPresentation.pick(id);if(!selectionReady)return;paidRun(()=>paidReveal(id));}
};
const priorFinish=finishView;
finishView=function(){if(mode==='preview')return priorFinish();try{localStorage.removeItem('prismvia.payment.'+paidAccount);}catch{}paidPack=null;selectionReady=false;document.body.classList.remove('revealing','choice-made');$id('result-bar').classList.remove('ready');$id('again').click();render();};
const priorCollection=collectionHTML;
collectionHTML=function(){const html=priorCollection();if(mode==='preview')return html;return `<p class="fineprint">${tr('noSecondPayment')}</p><button class="outline-btn" data-recover-payment>${tr('recoverPayment')}</button><form id="recover-payment-form" class="admin-form"><label>${tr('paymentHash')}</label><input name="tx" pattern="0x[0-9a-fA-F]{64}" placeholder="0x…" required><button class="outline-btn">${tr('recoverPayment')}</button></form>`+html;};
const legacyPaidCollection=collectionHTML;
collectionHTML=function(){if(mode==='preview')return legacyPaidCollection();return `<section class="paid-orders"><h3>${tr('orderHistory')}</h3><button class="outline-btn" data-sync-orders>${tr('loadOrders')}</button>${paidAccount===walletInfo?.account?paidOrders.map(o=>`<article class="paid-order"><b>${o.count} × 100K</b><span>${tr(o.status)}</span><code>${esc(short(o.id))}</code>${o.tx?`<a target="_blank" rel="noopener" href="${config.explorerUrl}/tx/${esc(o.tx)}">${esc(short(o.tx))} ↗</a>`:''}<button class="outline-btn" ${o.status==='ready'?'data-open-order':'data-retry-order'}="${esc(o.id)}" ${busy?'disabled':''}>${tr(o.status==='ready'?'openOrder':'retryOrder')}</button></article>`).join(''):''}${hasMoreOrders?`<button class="outline-btn" data-earlier-orders>${tr('earlierOrders')}</button>`:''}</section>`+legacyPaidCollection();};
const priorBind=bindPanel;
bindPanel=function(){priorBind();document.querySelector('[data-recover-payment]')?.addEventListener('click',()=>paidRun(async()=>{await paidLogin();const orders=await paidAPI('/api/orders');for(const order of orders){if(order.tx&&order.status!=='ready')await paidAPI('/api/orders/'+order.id+'/submit',{tx:order.tx});}paidOrders=await paidAPI('/api/orders');render();}));
 formHandlers.set('recover-payment-form',data=>paidRun(async()=>{await paidLogin();const tx=String(data.get('tx'));const orders=await paidAPI('/api/orders');const order=orders.find(o=>o.tx?.toLowerCase()===tx.toLowerCase())||orders.find(o=>o.status==='awaiting');if(!order)throw Error('No matching order. Contact support with this hash; do not pay again.');paidSave({...order,tx});await paidAPI('/api/orders/'+order.id+'/submit',{tx});notify(tr('recoverPayment'));}));
};
document.addEventListener('DOMContentLoaded',()=>{
 const oldReveal=$id('reveal-all').onclick;$id('reveal-all').onclick=()=>mode==='preview'?oldReveal():paidRun(async()=>{for(const c of paidPack?.cards||[])if(!c.revealed)await paidReveal(c.id);});
 const oldRedeem=$id('redeem-current').onclick;$id('redeem-current').onclick=()=>{if(mode==='preview')return oldRedeem();const cards=(paidPack?.cards||[]).filter(c=>c.revealed&&!c.redeemed);confirmAction(tr('redeem'),cards.length+' cards · '+tr('txConfirm'),async()=>{for(const card of cards){const result=await transact('claim',submit=>client.claim(card,null,submit));if(!result)break;card.redeemed=true;}render();});};
 document.querySelectorAll('[data-draw-count]').forEach(btn=>btn.onclick=()=>{if(!(mode==='preview'?game.s.pending:paidPack)){drawCount=Number(btn.dataset.drawCount);render();}});
 paidStatus();setInterval(()=>{if(!busy&&mode==='onchain')paidStatus();},30000);
 render();
});
const orderBind=bindPanel;
bindPanel=function(){orderBind();const sync=async()=>{await paidLogin();paidOrders=await paidAPI('/api/orders');hasMoreOrders=paidOrders.length===100;render();};document.querySelector('[data-sync-orders]')?.addEventListener('click',()=>paidRun(sync));
 document.querySelector('[data-earlier-orders]')?.addEventListener('click',()=>paidRun(async()=>{await paidLogin();const last=paidOrders.at(-1);if(!last)return;const page=await paidAPI('/api/orders?before='+last.id);paidOrders.push(...page);hasMoreOrders=page.length===100;render();}));
 document.querySelectorAll('[data-open-order]').forEach(button=>button.onclick=()=>paidRun(async()=>{await paidLogin();const order=await paidAPI('/api/orders/'+button.dataset.openOrder);if(order.status!=='ready')throw Error(tr('noSecondPayment'));await paidLoad(order);drawCount=order.count;paidSave(order);closePanel();}));
 document.querySelectorAll('[data-retry-order]').forEach(button=>button.onclick=()=>paidRun(async()=>{await paidLogin();const order=await paidAPI('/api/orders/'+button.dataset.retryOrder);let saved;try{saved=JSON.parse(localStorage.getItem('prismvia.payment.'+paidAccount)||'null');}catch{}const hash=order.tx||(saved?.id===order.id?saved.tx:null);if(!hash){drawCount=order.count;paidSave(order);closePanel();return;}await paidAPI('/api/orders/'+order.id+'/submit',{tx:hash});await sync();}));
};
