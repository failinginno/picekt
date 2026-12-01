'use strict';
// Production UI: balances always belong to the current BSC account.
Object.assign(COPY, {
 footer: ['AURIPACT · SPIRIT COLLECTION','AURIPACT · 精灵收藏','AURIPACT · スピリットコレクション','AURIPACT · 스피릿 컬렉션'],
 liveTokenBalance: ['Token balance','代币余额','トークン残高','토큰 잔액'],
 liveRefresh: ['Refresh balances','刷新余额','残高を更新','잔액 새로고침'],
 liveUnavailable: ['Unavailable','暂不可用','取得できません','조회 불가'],
 liveAuthorize: ['Verify wallet to view credits','验证钱包以查看抽卡券','ウォレットを確認して表示','지갑 인증 후 조회']
});
let liveBalance = null, liveBalanceRequest = 0, liveRefreshing = false;
const liveOriginalRender = render;
function liveBalanceText() {
 if (!walletInfo?.correctChain || liveBalance?.address !== walletInfo?.account) return '—';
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
