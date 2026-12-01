'use strict';
// Production UI: balances always belong to the current BSC account.
Object.assign(COPY, {
 footer: ['AURIPACT · SPIRIT COLLECTION','AURIPACT · 精灵收藏','AURIPACT · スピリットコレクション','AURIPACT · 스피릿 컬렉션'],
 copyAddressManually: ['Copy the token address shown above.','请手动复制上方代币合约地址。','表示されたアドレスをコピーしてください。','위의 계약 주소를 복사하세요.'],
 liveTokenBalance: ['Token balance','代币余额','トークン残高','토큰 잔액'],
 liveRefresh: ['Refresh balances','刷新余额','残高を更新','잔액 새로고침'],
 liveUnavailable: ['Unavailable','暂不可用','取得できません','조회 불가'],
 liveAuthorize: ['Verify wallet to view credits','验证钱包以查看抽卡券','ウォレットを確認して表示','지갑 인증 후 조회']
});
let liveBalance = null, liveBalanceRequest = 0, liveRefreshing = false;
const liveOriginalRender = render;
function liveBalanceText() {
 if (!walletInfo?.correctChain || (!liveBalance || liveBalance.address !== walletInfo?.account)) return '—';
 return liveBalance.error ? tr('liveUnavailable') : Number(ethers.formatUnits(liveBalance.amount, liveBalance.decimals)).toLocaleString(lang, {maximumFractionDigits: 6});
}
render = function () {
 liveOriginalRender();
 const box = document.getElementById('live-balances');
 if (!box) return;
 box.hidden = !walletInfo?.account;
 box.querySelector('[data-live-token]').textContent = tr('liveTokenBalance') + ': ' + liveBalanceText();
 box.querySelector('[data-live-credits]').textContent = tr('coupons') + ': ' + couponDisplay();
 box.querySelector('button').textContent = tr('liveRefresh');
 box.querySelector('button').disabled = liveRefreshing || !walletInfo?.correctChain;
};
async function refreshProductionBalances(authorize = false) {
 const request = ++liveBalanceRequest, account = walletInfo?.account;
 if (!account || !walletInfo?.correctChain) { liveBalance = null; couponAccount = null; render(); return; }
 liveRefreshing = true; render();
 try {
  const token = new ethers.Contract(config.tokenAddress, ['function balanceOf(address) view returns(uint256)','function decimals() view returns(uint8)'], client.provider);
  const [amount, decimals] = await Promise.all([token.balanceOf(account), token.decimals()]);
  if (request !== liveBalanceRequest || account !== walletInfo?.account) return;
  liveBalance = {address: account, amount, decimals};
 } catch (_) { if (request === liveBalanceRequest && account === walletInfo?.account) liveBalance = {address: account, error: true}; }
 try {
  if (request === liveBalanceRequest && account === walletInfo?.account && (authorize || (paidSession && paidAccount === account))) await loadCoupons();
 } finally { if (request === liveBalanceRequest) { liveRefreshing = false; render(); } }
}
const liveOriginalRefresh = refreshLive;
refreshLive = async function () { await liveOriginalRefresh(); await refreshProductionBalances(false); };
const liveOriginalConnect = connectWallet;
connectWallet = async function (raw) { await liveOriginalConnect(raw); if (walletInfo?.correctChain) await refreshProductionBalances(true); };
const liveOriginalWallet = walletHTML;
walletHTML = function () {
 const html = liveOriginalWallet();
 if (!walletInfo?.account) return html;
 return html + `<div class="metric-grid"><div><span>${tr('liveTokenBalance')}</span><b>${liveBalanceText()}</b></div><div><span>${tr('coupons')}</span><b>${couponDisplay()}</b></div></div><p class="fineprint">${esc(config.tokenAddress)}</p><button class="outline-btn" data-live-refresh>${tr(couponAccount?.address === walletInfo.account ? 'liveRefresh' : 'liveAuthorize')}</button>`;
};
const liveOriginalBind = bindPanel;
bindPanel = function () { liveOriginalBind(); document.querySelector('[data-live-refresh]')?.addEventListener('click', async () => { await refreshProductionBalances(true); if (panel === 'wallet') renderPanel(); }); };
document.addEventListener('DOMContentLoaded', () => {
 const box = document.createElement('div'); box.id = 'live-balances'; box.hidden = true;
 box.innerHTML = '<span data-live-token></span><span data-live-credits></span><button class="outline-btn" type="button"></button>';
 document.querySelector('.vault-panel').append(box);
 box.querySelector('button').onclick = () => refreshProductionBalances(true);
 const style = document.createElement('style'); style.textContent = '#live-balances{margin-top:18px;padding-top:14px;border-top:1px solid #d8b66744;display:grid;gap:10px;font-size:12px}#live-balances[hidden]{display:none}#live-balances button{padding:7px}.mode-switch{display:none!important}'; document.head.append(style);
 render();
 setInterval(() => { if (!document.hidden && !busy && !liveRefreshing && walletInfo?.correctChain) refreshProductionBalances(false); }, 30000);
});

document.addEventListener('DOMContentLoaded',()=>{
 const bar=document.createElement('aside');bar.className='official-links-bar';
 const labels={en:['Official X','Token contract','Copy','Copied'],zh:['官方 X','代币合约','复制','已复制'],ja:['公式 X','トークン契約','コピー','コピー済み'],ko:['공식 X','토큰 계약','복사','복사됨']}[lang]||['Official X','Token contract','Copy','Copied'];
 bar.innerHTML='<a href="https://x.com/AURIPACT" target="_blank" rel="noopener noreferrer">𝕏 '+labels[0]+' ↗</a><span class="official-address">'+labels[1]+'：<a href="https://bscscan.com/token/'+config.tokenAddress+'" target="_blank" rel="noopener noreferrer">'+config.tokenAddress+'</a></span><button type="button">'+labels[2]+'</button><span class="sr" role="status"></span>';
 bar.querySelector('button').onclick=async()=>{try{await navigator.clipboard.writeText(config.tokenAddress);bar.querySelector('button').textContent=labels[3];bar.querySelector('[role="status"]').textContent=labels[3];setTimeout(()=>bar.querySelector('button').textContent=labels[2],2000);}catch{notify(tr('copyAddressManually'));}};
 document.body.append(bar);const style=document.createElement('style');style.textContent='.official-links-bar{position:fixed;top:102px;left:50%;transform:translateX(-50%);z-index:12;display:flex;align-items:center;justify-content:center;gap:14px;max-width:94vw;padding:11px 16px;background:#fffdf6f5;border:1px solid #d8b66780;border-radius:12px;box-shadow:0 8px 24px #74591810;font:12px system-ui;color:#806329}.official-links-bar a{color:inherit;text-decoration:none}.official-links-bar>a{white-space:nowrap;font-weight:650}.official-address{font-size:11px;white-space:nowrap}.official-address a{font-family:ui-monospace,monospace}.official-links-bar button{border:1px solid #cfac58;border-radius:7px;background:#f6e9bd;color:#806329;padding:5px 9px;cursor:pointer;white-space:nowrap}.entrance-active .official-links-bar{visibility:hidden}@media(max-width:700px){.official-links-bar{top:90px;gap:7px;padding:8px 10px;flex-wrap:wrap;width:92vw;box-sizing:border-box}.official-address{order:3;flex-basis:100%;text-align:center;font-size:10px;white-space:normal;overflow-wrap:anywhere}.official-links-bar button{margin-left:6px}}';document.head.append(style);
});
