'use strict';
const LANGS = ['en', 'zh', 'ja', 'ko'];
let lang = new URL(location.href).searchParams.get('lang') || 'en';
if (!LANGS.includes(lang)) lang = 'en';
const tr = key => COPY[key]?.[LANGS.indexOf(lang)] || key;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const short = value => value ? value.slice(0, 6) + '…' + value.slice(-4) : '—';
const money = value => {
  if (typeof value !== 'bigint') {
    const n=BigInt(value),unit=BigInt(PreviewEngine.UNIT);
    return String(n/unit)+'.'+String(n%unit).padStart(9,'0').replace(/0+$/,'').padEnd(6,'0');
  }
  const [whole, fraction = ''] = ethers.formatEther(value).split('.');
  return whole + '.' + fraction.padEnd(6, '0');
};
const familyNames = { bnb: 'BNB SPIRITS' };
const artStyle = card => {const creature=creatureMeta(card);if(creature?.image)return `background-image:url('${creature.image}');background-size:${creature.cols*100}% ${creature.rows*100}%;background-position:${creature.cols>1?creature.col/(creature.cols-1)*100:50}% ${creature.rows>1?creature.row/(creature.rows-1)*100:50}%;background-repeat:no-repeat`;return creature?`background-image:url('${window.CREATURE_IMAGE_DATA?.[creature.tier]||'assets/creatures/'+creature.tier+'.png'}');background-size:cover;background-position:center`:'background:linear-gradient(135deg,#fbf5e3,#e5d3a0)';};
const previewStorage = {
  getItem(key) {
    if (location.hash.startsWith('#preview=')) {
      try { return decodeURIComponent(escape(atob(location.hash.slice(9)))); } catch {}
    }
    try { return localStorage.getItem(key); } catch { return null; }
  },
  setItem(key, value) {
    let persisted = false;
    try { localStorage.setItem(key, value); persisted = localStorage.getItem(key) === value; } catch {}
    // Storage-restricted previews keep ONLY simulated state in an editable URL fragment.
    if (!persisted || location.hash.startsWith('#preview=')) {
      try { history.replaceState(null, '', location.pathname + location.search + '#preview=' + btoa(unescape(encodeURIComponent(value)))); } catch {}
    }
  },
};
const game = new PreviewEngine.PreviewGame(previewStorage);
const config = window.PRISMVIA_CONFIG;
let mode = 'onchain', panel = null, returnFocus = null, animationEntering = true, selectionReady = false;
let busy = false, refreshing = false, walletInfo = null, vaultState = null, refreshSequence = 0, chainError = null;
let filter = 'all', payoutCard = null, txStage = '', transactions = [], confirmation = null;
const liveCards = new Map(), cursors = new Map(), scanned = new Map(), wallets = new Map();
const formHandlers = new Map();
const client = new PrismWallet.VaultClient(config, ethers, window.REWARD_VAULT_ABI, () => {
  refreshSequence++; walletInfo = null; vaultState = null; liveCards.clear(); cursors.clear(); scanned.clear();
  render(); refreshLive();
});
const $id = id => document.getElementById(id);
const visual = card => ({ ...card, name: NAMES[card.artIndex][LANGS.indexOf(lang)], label: tr(PreviewEngine.TIERS[card.tier]),
  tier: PreviewEngine.TIERS[card.tier], family: 'bnb', art: 'sparkle', no: String(card.id).padStart(3, '0'), mark: ['●', '◇', '◆', '✦', '★'][card.tier] });
const vaultEntries = () => config.vaultAddress ? [{ address: config.vaultAddress, deploymentBlock: config.deploymentBlock }, ...config.legacyVaults] : config.legacyVaults;
const cardKey = card => card.vaultAddress.toLowerCase() + ':' + card.id;
const explorer = (type, value) => {
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(config.explorerUrl)) return '';
  if (type === 'tx' ? !/^0x[0-9a-f]{64}$/i.test(value) : !/^0x[0-9a-f]{40}$/i.test(value)) return '';
  return config.explorerUrl + '/' + type + '/' + value;
};
function addressHTML(address) {
  const url = explorer('address', address);
  return url ? `<a class="address" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(address)}">${esc(short(address))} ↗</a>` : `<span class="address">${esc(address || '—')}</span>`;
}
function notify(message) {
  $id('toast').textContent = message; $id('toast').classList.add('show');
  clearTimeout(notify.timer); notify.timer = setTimeout(() => $id('toast').classList.remove('show'), 5000);
}
function errorText(error) {
  if (Number(error?.code) === 4001 || error?.code === 'ACTION_REJECTED' || error?.code === 'TRANSACTION_REPLACED' && error.cancelled) return tr('rejected');
  const names = { AlreadyClaimed: 'usedError', NotBeneficiary: 'notBeneficiary', UnknownReward: 'unknownReward',
    InvalidAddress: 'addressError', DelayNotElapsed: 'delayError', PendingOperation: 'pendingError',
    NoPendingOperation: 'noPendingError', OwnableUnauthorizedAccount: 'unauthorized', VaultRetired: 'retiredError',
    AllocationsUnavailable: 'pausedError', NoAvailableBalance: 'fundError', TransferFailed: 'txFailed' };
  const name = error?.revert?.name;
  return tr(names[name] || (COPY[error?.message] ? error.message : 'rpcError'));
}
function action(fn) { try { fn(); render(); } catch (error) { notify(errorText(error)); } }
function setText(id, value) { const element = $id(id); if (element) element.textContent = value; }
function statusLabel(state) { return tr(state?.retired ? 'retired' : state?.paused ? 'paused' : 'active'); }
function currentState() {
  if (mode === 'preview') return { ...game.s, free: game.free(), migration: game.s.migration };
  return vaultState;
}
function render() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  document.title = 'AURIPACT · BNB Buddies';
  document.body.dataset.mode = mode;
  document.querySelectorAll('[data-copy]').forEach(element => {
    if (element.dataset.copy === 'hero') element.innerHTML = tr('hero'); else element.textContent = tr(element.dataset.copy);
  });
  document.querySelectorAll('button[data-mode]').forEach(button => { button.classList.toggle('selected', button.dataset.mode === mode); button.setAttribute('aria-pressed', String(button.dataset.mode === mode)); button.disabled = busy || document.body.classList.contains('revealing'); });
  setText('mode-note', tr(mode === 'preview' ? 'previewNote' : 'chainNote'));
  setText('vault-label', tr(mode === 'preview' ? 'previewNote' : client.configured() ? 'chainNote' : 'notDeployed'));
  setText('wallet-button', walletInfo?.account ? short(walletInfo.account) : tr('connect'));
  $id('wallet-button').classList.toggle('connected', !!walletInfo?.account);
  const state = currentState();
  setText('treasury', state ? money(state.balance) + ' BNB' : '— BNB');
  setText('reserved', state ? money(state.reserved) + ' BNB' : '—');
  setText('pool', state ? money(state.free) + ' BNB' : '—');
  setText('vault-status', state ? statusLabel(state) : tr('notDeployed'));
  $id('vault-status').classList.toggle('muted-state', !state || state.paused || state.retired);
  setText('day', 'SERIES 01 / GOLDEN COMPANIONS');
  const reason = mode === 'preview' ? game.reason() : 'liveDrawUnavailable';
  $id('open-trigger').disabled = animationEntering || busy || !!reason;
  setText('open-trigger', tr(mode === 'preview' && game.s.pending ? 'resume' : mode === 'preview' ? 'open' : 'liveDrawUnavailable'));
  if (mode === 'onchain') setText('open-trigger', tr('liveSoon'));
  setText('eligibility-hint', mode === 'preview' ? (reason ? tr(reason) : tr('freePreview')) : tr('liveDrawUnavailable'));
  setText('cost-hint', tr(mode === 'preview' ? 'noRealTransfer' : walletInfo?.correctChain ? 'chainNote' : 'wrongNetwork'));
  $id('hit').setAttribute('aria-label', tr('open')); $id('hit').setAttribute('aria-disabled', String(!!reason || busy));
  $id('language').value = lang;
  setText('choice-title', tr('chooseTitle')); setText('choice-hint', tr('chooseHint'));
  const packCards = game.s.pending?.cardIds.map(id => game.s.cards.find(card => card.id === id)) || [];
  const unredeemed = packCards.filter(card => !card.redeemed);
  setText('card-reward', money(unredeemed.reduce((sum, card) => sum + card.amount, 0)) + ' BNB');
  $id('redeem-current').disabled = !selectionReady || !unredeemed.length || busy;
  const round = game.s.round;
  setText('round-status', mode === 'preview' && round ? tr('roundId') + ' ' + round.id + ' · ' + game.remainingCards() + ' / ' + round.counts.reduce((a,b)=>a+b,0) : tr('rounds'));
  document.querySelector('.pack .tag').textContent = 'TEAR TO DISCOVER →';
  document.querySelectorAll('.pack .mark').forEach(element => element.textContent = 'buddies');
  document.querySelector('.pack .foot.l').textContent = 'GOLDEN COMPANIONS';
  document.querySelector('.pack .foot.r').textContent = '5 CARDS / KEEP ALL';
  document.querySelector('.pack .blurb').textContent = 'Five companions. All yours.';
  document.querySelector('.series').textContent = 'SERIES 01';
  $id('tx-banner').hidden = !busy; setText('tx-progress', txStage);
  $id('keep-card').disabled = busy;
  document.querySelectorAll('.scene .card').forEach(element => {
    const card = game.s.cards.find(card => String(card.id) === element.dataset.cardId);
    if (card) { element.querySelector('.name').textContent = NAMES[card.artIndex][LANGS.indexOf(lang)]; element.querySelector('.rar').textContent = tr(PreviewEngine.TIERS[card.tier]); }
  });
  if (panel) renderPanel();
}
function openPanel(type) {
  if (!panel) returnFocus = document.activeElement;
  panel = type; payoutCard = null; $id('overlay').hidden = false; renderPanel();
  requestAnimationFrame(() => $id('close-panel').focus());
}
function closePanel() { panel = null; payoutCard = null; $id('overlay').hidden = true; returnFocus?.focus?.(); }
function walletHTML() {
  const info = walletInfo;
  if (!info?.account) return `<p class="modal-sub">${tr('walletHint')}</p><div class="wallet-options">${wallets.size ? [...wallets].map(([key, wallet]) => `<button class="wallet-option" data-wallet="${esc(key)}"><span class="wallet-symbol">◈</span>${esc(wallet.name)}<span>↗</span></button>`).join('') : `<div class="empty-state"><span>◈</span><p>${tr('noWallet')}</p></div>`}</div><p class="fineprint">${tr('walletSafety')}</p>`;
  return `<div class="wallet-summary"><div class="wallet-symbol">◈</div><span class="full-address">${esc(info.account)}</span><h3>${money(info.balance)} BNB</h3><span class="status-pill">${esc(info.correctChain ? config.chainName : tr('wrongNetwork'))}</span></div><div class="panel-actions">${!info.correctChain ? `<button class="gold-btn" data-switch>${tr('switchNetwork')}</button>` : ''}<button class="outline-btn" data-refresh>${tr('refresh')}</button><button class="outline-btn" data-disconnect>${tr('disconnect')}</button></div><p class="fineprint">${tr('walletSafety')}</p>`;
}
function migrationHTML(state) {
  const migration = state?.migration;
  return `<div class="migration-box"><div class="section-heading"><h3>${tr('migration')}</h3><span class="delay-pill">48h</span></div><p>${tr('migrationInfo')}</p>${migration ? `<dl><dt>${tr('destination')}</dt><dd>${mode === 'preview' ? `<span class="full-address">${esc(migration.target)}</span>` : addressHTML(migration.target)}</dd><dt>${tr('executableAt')}</dt><dd>${new Date(migration.at).toLocaleString(lang)}</dd>${migration.reason ? `<dt>${tr('reason')}</dt><dd>${esc(migration.reason)}</dd>` : ''}</dl><b class="countdown" data-countdown="${migration.at}"></b>` : `<span class="subtle">${tr('noMigration')}</span>`}</div>`;
}
function vaultHTML() {
  const state = currentState();
  if (!state) return `<div class="empty-state"><span>◈</span><h3>${tr(client.configured() ? 'connectFirst' : 'notDeployed')}</h3><p>${tr('liveDrawUnavailable')}</p><button class="gold-btn" data-connect>${tr('connect')}</button></div>`;
  return `<div class="vault-total"><span class="status-pill">${esc(statusLabel(state))}</span><label>${tr('balance')}</label><strong>${money(state.balance)} <small>BNB</small></strong></div><div class="metric-grid"><div><span>${tr('reserved')}</span><b>${money(state.reserved)} BNB</b></div><div><span>${tr('available')}</span><b>${money(state.free)} BNB</b></div></div>${mode === 'onchain' ? `<dl class="vault-addresses"><dt>${tr('vault')}</dt><dd>${addressHTML(state.address)}</dd><dt>${tr('owner')}</dt><dd>${addressHTML(state.owner)}</dd><dt>${tr('issuer')}</dt><dd>${addressHTML(state.issuer)}</dd></dl>` : `<p class="fineprint">${tr('previewNote')}</p>`}${migrationHTML(state)}<div class="panel-actions"><button class="outline-btn" data-refresh>${tr('refresh')}</button></div>`;
}
function collectionHTML() {
  const cards = mode === 'preview' ? game.s.cards : [...liveCards.values()];
  const shown = cards.filter(card => filter === 'all' || (filter === 'redeemed' ? card.redeemed : !card.redeemed));
  const lookup = mode === 'onchain' ? `<form id="lookup-form" class="lookup-form"><label for="reward-id">${tr('rewardId')}</label><div class="input-row"><input id="reward-id" name="rewardId" placeholder="0x…" required pattern="0x[0-9a-fA-F]{64}" autocomplete="off"><button class="outline-btn" type="submit" ${busy ? 'disabled' : ''}>${tr('lookup')}</button></div><label for="reward-vault">${tr('originalVault')}</label><select id="reward-vault" name="vaultAddress">${vaultEntries().map(entry => `<option value="${esc(entry.address)}">${esc(entry.address)}</option>`).join('')}</select></form>` : '';
  return `<div class="collection-toolbar"><div class="filter-tabs">${['all', 'claimable', 'redeemed'].map(key => `<button class="${filter === key ? 'selected' : ''}" data-filter="${key}" aria-pressed="${filter === key}">${tr(key)} <small>${cards.filter(c => key === 'all' || (key === 'redeemed' ? c.redeemed : !c.redeemed)).length}</small></button>`).join('')}</div><button class="icon-button" data-refresh aria-label="${tr('refresh')}">↻</button></div>${mode === 'preview' ? `<p class="fineprint">${tr('previewNote')} · ${tr('received')}: ${money(game.s.received)} BNB</p>` : `<p class="fineprint">${esc(walletInfo?.account || tr('connectFirst'))}</p>`}<div class="buddy-collection">${shown.map(card => {
    const live = card.source === 'chain', tier = live ? 'common' : PreviewEngine.TIERS[card.tier], key = live ? cardKey(card) : card.id;
    return `<article class="collection-item ${tier} ${card.redeemed ? 'is-redeemed' : ''}"><div class="buddy-art ${live ? 'registered-art' : ''}" ${live ? '' : `style="${artStyle(card)}"`}>${live ? '<span>◈</span>' : ''}<span class="rarity-chip ${tier}">${live ? tr('chainReward') : tr(tier)}</span></div><h3>${live ? tr('chainReward') : NAMES[card.artIndex][LANGS.indexOf(lang)]}</h3><b>${money(card.amount)} BNB</b><p class="card-status">${tr(card.redeemed ? 'redeemed' : 'claimable')}</p>${live ? `<p class="reward-id" title="${esc(card.id)}">${esc(short(card.id))}</p><p class="fineprint">${tr('originalVault')}: ${addressHTML(card.vaultAddress)}</p>` : ''}<button class="${card.redeemed ? 'outline-btn' : 'gold-btn'}" data-redeem="${esc(key)}" ${card.redeemed || busy ? 'disabled' : ''}>${tr(card.redeemed ? 'redeemed' : live ? 'redeem' : 'singleDemoRedeem')}</button></article>`;
  }).join('')}</div>${!shown.length ? `<div class="empty-state"><span>✦</span><p>${tr(mode === 'preview' ? 'empty' : 'emptyChain')}</p></div>` : ''}${lookup}${mode === 'onchain' && client.configured() ? `<button class="outline-btn" data-older ${busy || refreshing || [...cursors.values()].every(value => value === null) && cursors.size > 0 ? 'disabled' : ''}>${tr(refreshing ? 'loading' : 'loadOlder')}</button><p class="fineprint">${[...scanned].map(([address, range]) => esc(short(address)) + ': ' + range.from + ' – ' + range.to).join(' · ')}</p>` : ''}`;
}
function activityHTML() {
  const entries = mode === 'preview' ? game.s.history : transactions.filter(tx => tx.account?.toLowerCase() === walletInfo?.account?.toLowerCase() && tx.chainId === config.chainId);
  const labels = { draw: 'open', claim: 'redeem', deposit: 'deposit', pause: 'pause', resume: 'unpause', schedule: 'schedule', cancel: 'cancelMigration', migrate: 'executeMigration', setAllocationsPaused: 'tools', scheduleMigration: 'schedule', scheduleIssuerChange: 'scheduleIssuer', cancelIssuerChange: 'cancelIssuer', executeIssuerChange: 'executeIssuer' };
  return entries.length ? `<div class="activity-list">${entries.map(entry => `<article><div><b>${tr(labels[entry.type] || entry.type)}</b><span>${new Date(entry.at).toLocaleString(lang)}</span></div><div>${entry.amount ? '<b>' + money(entry.amount) + ' BNB</b>' : ''}${entry.hash ? `<a href="${esc(explorer('tx', entry.hash))}" target="_blank" rel="noopener noreferrer">${tr(entry.status === 'confirmed' ? 'txSuccess' : entry.status === 'failed' ? 'txFailed' : 'txPending')} ↗</a>` : `<small>${tr('preview')}</small>`}</div></article>`).join('')}</div>` : `<div class="empty-state"><span>↗</span><p>${tr('noActivity')}</p></div>`;
}
function adminHTML() {
  const state = currentState(), isPreview = mode === 'preview';
  if (!state) return `<p class="modal-sub">${tr(client.configured() ? 'connectFirst' : 'notDeployed')}</p><button class="gold-btn" data-connect>${tr('connect')}</button>`;
  const isOwner = isPreview || walletInfo?.account?.toLowerCase() === state.owner.toLowerCase();
  const acceptingOwner = !isPreview && walletInfo?.account?.toLowerCase() === state.pendingOwner.toLowerCase();
  if (!isOwner && !acceptingOwner) return `<p class="modal-sub">${tr('unauthorized')}</p><p>${tr('owner')}: ${addressHTML(state.owner)}</p>${migrationHTML(state)}`;
  const disabled = busy ? 'disabled' : '';
  return `<p class="modal-sub">${tr(isPreview ? 'noRealTransfer' : 'adminInfo')}</p>${isOwner ? `<div class="admin-strip"><span class="status-pill">${esc(statusLabel(state))}</span><button class="outline-btn" data-admin="pause" ${disabled} ${state.retired || state.migration ? 'disabled' : ''}>${tr(state.paused ? 'unpause' : 'pause')}</button></div>${isPreview ? `<div class="control-grid"><button data-demo="fund" ${disabled}>${tr('addPreview')}</button><button data-demo="advance" ${disabled}>${tr('advance')}</button><button data-demo="reset" ${disabled}>${tr('reset')}</button></div>` : `<form id="deposit-form" class="admin-form"><label for="deposit-value">${tr('deposit')} · BNB</label><div class="input-row"><input id="deposit-value" name="amount" inputmode="decimal" placeholder="0.01" required pattern="[0-9]+(\.[0-9]{1,18})?"><button class="outline-btn" ${disabled}>${tr('deposit')}</button></div></form>`}${migrationHTML(state)}${state.migration ? `<div class="panel-actions"><button class="outline-btn" data-admin="cancelMigration" ${disabled}>${tr('cancelMigration')}</button><button class="gold-btn" data-admin="executeMigration" data-execute-at="${state.migration.at}" ${disabled}>${tr('executeMigration')}</button></div>` : `<form id="migration-form" class="admin-form"><label for="migration-target">${tr('destination')}</label><input id="migration-target" name="target" placeholder="0x…" required pattern="0x[0-9a-fA-F]{40}" autocomplete="off"><label for="migration-reason">${tr('reason')}</label><textarea id="migration-reason" name="reason" maxlength="200" required></textarea><button class="gold-btn" ${disabled}>${tr('schedule')}</button></form>`}` : ''}${!isPreview && isOwner && !state.retired ? `<details class="advanced-tools"><summary>${tr('issuerChange')}</summary><p class="fineprint">${tr('adminInfo')}</p>${state.pendingIssuer !== ethers.ZeroAddress ? `<p>${addressHTML(state.pendingIssuer)}</p><b class="countdown" data-countdown="${state.issuerChangeAt}"></b><div class="panel-actions"><button class="outline-btn" data-admin="cancelIssuerChange" ${disabled}>${tr('cancelIssuer')}</button><button class="outline-btn" data-admin="executeIssuerChange" data-execute-at="${state.issuerChangeAt}" ${disabled}>${tr('executeIssuer')}</button></div>` : `<form id="issuer-form" class="admin-form"><label for="new-issuer">${tr('issuer')}</label><input id="new-issuer" name="target" placeholder="0x…" required pattern="0x[0-9a-fA-F]{40}"><button class="outline-btn" ${disabled}>${tr('scheduleIssuer')}</button></form>`}</details>` : ''}${!isPreview && (isOwner || acceptingOwner) ? `<details class="advanced-tools"><summary>${tr('ownership')}</summary>${state.pendingOwner !== ethers.ZeroAddress ? `<p>${tr('newOwner')}: ${addressHTML(state.pendingOwner)}</p>` : ''}${acceptingOwner ? `<button class="gold-btn" data-admin="acceptOwnership" ${disabled}>${tr('acceptOwnership')}</button>` : `<form id="owner-form" class="admin-form"><label for="new-owner">${tr('newOwner')}</label><input id="new-owner" name="target" placeholder="0x…" required pattern="0x[0-9a-fA-F]{40}"><button class="outline-btn" ${disabled}>${tr('transferOwnership')}</button></form>`}</details>` : ''}`;
}
function parsePreviewBNB(value) {
  if (!/^[0-9]+(?:\.[0-9]{1,9})?$/.test(value)) throw Error('amountError');
  const amount = Number(ethers.parseUnits(value, 9));
  if (!Number.isSafeInteger(amount) || amount <= 0) throw Error('amountError');
  return amount;
}
function roundsHTML() {
  if (mode !== 'preview') return `<p class="modal-sub">${tr('roundManagerMissing')}</p>`;
  const round = game.s.round;
  if (!round) return `<p class="modal-sub">${tr('roundEmptyError')}</p>`;
  const remaining = game.remainingCards();
  return `<div class="round-heading"><span class="status-pill">${tr('roundId')} ${round.id} · ${tr(round.closed ? 'roundClosed' : 'active')}</span><strong>${money(round.budget)} BNB</strong><small>${tr('initialBudget')}</small></div><div class="metric-grid"><div><span>${tr('remainingCards')}</span><b>${remaining} / ${round.counts.reduce((a,b)=>a+b,0)}</b></div><div><span>${tr('roundReserve')}</span><b>${money(round.remainingLiability)} BNB</b></div><div><span>${tr('previewTokens')}</span><b>${game.s.tokenBalance.toLocaleString('en-US')}</b></div><div><span>${tr('consumedTokens')}</span><b>${game.s.tokensConsumed.toLocaleString('en-US')}</b></div></div><div class="round-table-wrap"><table class="round-table"><thead><tr><th>${tr('cardGrade')}</th><th>${tr('inventory')}</th><th>${tr('nextOdds')}</th><th>${tr('ratio')}</th><th>${tr('cardReward')}</th></tr></thead><tbody>${PreviewEngine.TIERS.map((tier,i)=>`<tr><td><span class="tier-dot ${tier}"></span>${tr(tier)}</td><td>${round.remaining[i]} / ${round.counts[i]}</td><td>${remaining ? (round.remaining[i]/remaining*100).toFixed(2) : '0.00'}%</td><td>${PreviewEngine.PERCENTAGES[i]}%</td><td>${money(PreviewEngine.amountFor(round.budget,i))}</td></tr>`).join('')}</tbody></table></div><p class="modal-sub">${tr('roundFunding')}</p><p class="fineprint">${tr('roundNotice')}</p><p class="fineprint">${tr('tokenNotConnected')}</p>`;
}
function roundAdminHTML() {
  const round = game.s.round, active = round && !round.closed;
  return `<section class="round-admin"><div class="section-heading"><h3>${tr('rounds')}</h3><button class="outline-btn" data-open-panel="rounds">${tr('details')}</button></div><p class="fineprint">${tr('roundFunding')}</p>${active ? `<div class="round-current"><b>${tr('roundId')} ${round.id} · ${money(round.budget)} BNB</b><span>${tr('remainingCards')}: ${game.remainingCards()}</span><button class="outline-btn" data-close-round ${busy?'disabled':''}>${tr('closeRound')}</button></div><p class="fineprint">${tr('closeRoundInfo')}</p>` : `<form id="round-form" class="admin-form"><label for="round-budget">${tr('budgetAmount')}</label><input id="round-budget" name="budget" value="0.1" inputmode="decimal" required><div class="round-counts">${PreviewEngine.TIERS.map((tier,i)=>`<label class="${tier}" for="count-${tier}"><span>${tr(tier)} · ${PreviewEngine.PERCENTAGES[i]}%</span><input id="count-${tier}" name="${tier}" type="number" min="0" max="20" step="1" value="${PreviewEngine.DEFAULT_COUNTS[i]}" required></label>`).join('')}</div><output id="round-plan" aria-live="polite"></output><button class="gold-btn" ${busy||game.s.pending||game.s.paused||game.s.retired||game.s.migration?'disabled':''}>${tr('startRound')}</button></form>`}<p class="fineprint">${tr('roundNotice')}</p><div class="token-preview"><span>${tr('previewTokens')}: ${game.s.tokenBalance.toLocaleString('en-US')}</span><button class="outline-btn" data-demo="tokens">${tr('addTokens')}</button></div></section>`;
}
function updateRoundPlan() {
  const form = $id('round-form'), output = $id('round-plan'); if (!form || !output) return;
  try {
    const data = new FormData(form), p = PreviewEngine.plan(parsePreviewBNB(String(data.get('budget'))), PreviewEngine.TIERS.map(tier => Number(data.get(tier))));
    output.textContent = p.total + ' ' + tr('remainingCards') + ' · ' + tr('totalLiability') + ': ' + money(p.liability) + ' BNB / ' + money(p.budget) + ' BNB';
    output.classList.remove('invalid');
  } catch(error) { output.textContent = errorText(error); output.classList.add('invalid'); }
}
function renderPanel() {
  const title = { cards: 'cards', vault: 'vault', rules: 'rules', rounds: 'rounds', wallet: 'wallet', activity: 'activity', admin: mode === 'preview' ? 'demoTools' : 'tools', payout: 'redeem' }[panel];
  setText('modal-title', tr(title));
  const html = panel === 'cards' ? collectionHTML() : panel === 'rounds' ? roundsHTML() : panel === 'vault' ? vaultHTML() : panel === 'wallet' ? walletHTML() : panel === 'rules' ? `<div class="rules-copy">${esc(tr('rulesText')).replace(/\n/g, '<br>')}</div>` : panel === 'activity' ? activityHTML() : panel === 'admin' ? (mode === 'preview' ? roundAdminHTML() : '') + adminHTML() : payoutHTML();
  $id('modal-content').innerHTML = html;
  bindPanel(); tickCountdowns(); updateRoundPlan();
}
function bindPanel() {
  const content = $id('modal-content');
  formHandlers.clear();
  content.querySelectorAll('[data-open-panel]').forEach(button => button.onclick = () => openPanel(button.dataset.openPanel));
  content.querySelectorAll('[data-wallet]').forEach(button => button.onclick = () => connectWallet(wallets.get(button.dataset.wallet).provider));
  content.querySelectorAll('[data-connect]').forEach(button => button.onclick = () => openPanel('wallet'));
  content.querySelectorAll('[data-refresh]').forEach(button => button.onclick = () => mode === 'preview' ? render() : refreshLive());
  content.querySelectorAll('[data-switch]').forEach(button => button.onclick = async () => { try { await client.switchNetwork(); await refreshLive(); } catch (error) { notify(errorText(error)); } });
  content.querySelectorAll('[data-disconnect]').forEach(button => button.onclick = () => { client.disconnect(); refreshSequence++; walletInfo = null; vaultState = null; liveCards.clear(); cursors.clear(); scanned.clear(); render(); });
  content.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => { filter = button.dataset.filter; renderPanel(); });
  content.querySelectorAll('[data-redeem]').forEach(button => button.onclick = () => {
    if (mode === 'preview') action(() => { game.redeem(Number(button.dataset.redeem)); notify(tr('demoSuccess')); });
    else { payoutCard = liveCards.get(button.dataset.redeem); panel = 'payout'; renderPanel(); }
  });
  content.querySelectorAll('[data-demo]').forEach(button => button.onclick = () => {
    const kind = button.dataset.demo;
    if (kind === 'reset') confirmAction(tr('resetConfirm'), tr('resetInfo'), () => { game.reset(); closePanel(); finishView(); notify(tr('demoSuccess')); });
    else action(() => { if (kind === 'fund') game.deposit(100000000); else if (kind === 'tokens') game.addTokens(); else game.advanceDelay(); notify(tr('demoSuccess')); });
  });
  content.querySelectorAll('[data-admin]').forEach(button => button.onclick = () => {
    const kind = button.dataset.admin, state = currentState();
    if (kind === 'pause') return adminAction('setAllocationsPaused', [!state.paused], tr(state.paused ? 'unpause' : 'pause'));
    const labels = { cancelMigration: 'cancelMigration', executeMigration: 'executeMigration', cancelIssuerChange: 'cancelIssuer', executeIssuerChange: 'executeIssuer', acceptOwnership: 'acceptOwnership' };
    adminAction(kind, [], tr(labels[kind]));
  });
  const bindForm = (id, callback) => { if ($id(id)) formHandlers.set(id, callback); };
  bindForm('round-form', data => {
    try {
      const budget = parsePreviewBNB(String(data.get('budget'))), counts = PreviewEngine.TIERS.map(tier => Number(data.get(tier)));
      const p = PreviewEngine.plan(budget, counts);
      confirmAction(tr('startRound'), money(budget) + ' BNB\n' + p.total + ' ' + tr('remainingCards') + '\n' + tr('totalLiability') + ': ' + money(p.liability) + ' BNB', () => action(() => { game.openRound(budget, counts); notify(tr('demoSuccess')); }));
    } catch(error) { notify(errorText(error)); }
  });
  content.querySelectorAll('[data-close-round]').forEach(button => button.onclick = () => confirmAction(tr('closeRound'), tr('closeRoundInfo'), () => action(() => { game.closeRound(); notify(tr('demoSuccess')); })));
  const roundForm = $id('round-form'); if (roundForm) roundForm.addEventListener('input', updateRoundPlan);
  bindForm('migration-form', data => { const target = String(data.get('target')), reason = String(data.get('reason')).trim(); try { client.address(target); if (!reason) throw Error('reasonError'); adminAction('scheduleMigration', [target, reason], tr('schedule'), target + '\n' + reason + '\n' + tr('migrationInfo')); } catch (error) { notify(errorText(error)); } });
  bindForm('issuer-form', data => adminAction('scheduleIssuerChange', [String(data.get('target'))], tr('scheduleIssuer'), String(data.get('target')) + '\n48h'));
  bindForm('owner-form', data => adminAction('transferOwnership', [String(data.get('target'))], tr('transferOwnership'), String(data.get('target'))));
  bindForm('deposit-form', data => { const amount = String(data.get('amount')); try { if (ethers.parseEther(amount) <= 0n) throw Error('amountError'); confirmAction(tr('deposit'), amount + ' BNB\n' + config.vaultAddress, () => transact('deposit', submit => client.deposit(amount, submit))); } catch { notify(tr('amountError')); } });
  bindForm('lookup-form', async data => { try { const card = await client.reward(String(data.get('rewardId')), String(data.get('vaultAddress'))); liveCards.set(cardKey(card), card); renderPanel(); } catch (error) { notify(errorText(error)); } });
  bindForm('payout-form', data => { const recipient = String(data.get('recipient')).trim(); if (recipient) { try { client.address(recipient); } catch (error) { return notify(errorText(error)); } } const card = payoutCard; confirmAction(tr('redeem'), money(card.amount) + ' BNB\n' + (recipient || walletInfo.account) + '\n' + short(card.vaultAddress), async () => {
    const result = await transact('claim', submit => client.claim(card, recipient || null, submit));
    if (result) { liveCards.set(cardKey(result.reward), result.reward); panel = 'cards'; payoutCard = null; render(); }
  }); });
  const older = content.querySelector('[data-older]'); if (older) older.onclick = () => loadOlder();
}
function payoutHTML() {
  if (!payoutCard) return '';
  return `<div class="vault-total"><label>${tr('chainReward')}</label><strong>${money(payoutCard.amount)} <small>BNB</small></strong></div><p class="fineprint">${tr('originalVault')}: ${addressHTML(payoutCard.vaultAddress)}</p><form id="payout-form" class="admin-form"><label for="payout-recipient">${tr('receiver')}</label><input id="payout-recipient" name="recipient" placeholder="${esc(walletInfo?.account || '0x…')}" pattern="0x[0-9a-fA-F]{40}" autocomplete="off"><p class="fineprint">${tr('receiverHint')}</p><button class="gold-btn" ${busy ? 'disabled' : ''}>${tr('redeem')}</button></form>`;
}
function confirmAction(title, description, fn) {
  if (busy) return;
  confirmation = fn; setText('confirm-title', title); setText('confirm-description', description);
  setText('confirm-accept', tr('confirm')); setText('confirm-cancel', tr('cancel'));
  $id('confirm-overlay').hidden = false; $id('confirm-cancel').focus();
}
function adminAction(method, args, label, description = '') {
  const state = currentState();
  if (!description && method === 'executeMigration') description = (state.migration?.target || '') + '\n' + money(state.free) + ' BNB\n' + tr('migrationInfo');
  if (!description && method === 'cancelMigration') description = state.migration?.target || label;
  if (!description && method === 'executeIssuerChange') description = state.pendingIssuer;
  if (!description && method === 'acceptOwnership') description = state.owner + ' → ' + walletInfo?.account;
  confirmAction(label, description || label, () => {
    if (mode === 'preview') action(() => {
      if (method === 'setAllocationsPaused') game.pause(args[0]);
      else if (method === 'scheduleMigration') game.scheduleMigration(...args);
      else if (method === 'cancelMigration') game.cancelMigration();
      else if (method === 'executeMigration') game.executeMigration();
      notify(tr('demoSuccess'));
    }); else transact(method, submit => client.admin(method, args, submit));
  });
}
async function transact(type, fn) {
  if (busy) return null;
  busy = true; txStage = tr('txConfirm'); let record = null;
  render();
  try {
    const result = await fn(hash => {
      if (record) record.hash = hash;
      else { record = { hash, type, account: walletInfo?.account, chainId: config.chainId, at: Date.now(), status: 'pending' }; transactions.unshift(record); }
      saveTransactions(); txStage = tr('txPending'); render();
    });
    if (record) { record.status = 'confirmed'; saveTransactions(); }
    notify(tr('txSuccess')); return result;
  } catch (error) {
    if (record && (error.receipt?.status === 0 || error.code === 'TRANSACTION_REPLACED' && error.cancelled)) { record.status = 'failed'; saveTransactions(); }
    notify(errorText(error)); return null;
  } finally { busy = false; txStage = ''; await refreshLive(); render(); }
}
function saveTransactions() { try { localStorage.setItem('prismvia.transactions.v1', JSON.stringify(transactions.slice(0, 100))); } catch {} }
async function connectWallet(raw) {
  if (busy) return;
  try { await client.connect(raw); await refreshLive(); render(); } catch (error) { notify(errorText(error)); }
}
async function refreshLive() {
  const sequence = ++refreshSequence; chainError = null;
  try {
    const info = await client.wallet(); if (sequence !== refreshSequence) return;
    walletInfo = info;
    if (!info?.account || !info.correctChain) { vaultState = null; render(); return; }
    const snapshot = client.configured() ? await client.snapshot() : null;
    if (sequence !== refreshSequence) return; vaultState = snapshot;
    for (const [key, card] of liveCards) {
      const current = await client.reward(card.id, card.vaultAddress);
      if (sequence !== refreshSequence) return; liveCards.set(key, current);
    }
    for (const tx of transactions.filter(tx => tx.status === 'pending' && tx.chainId === config.chainId && tx.account?.toLowerCase() === info.account.toLowerCase()).slice(0, 10)) {
      const receipt = await client.provider.getTransactionReceipt(tx.hash);
      if (sequence !== refreshSequence) return;
      if (receipt) tx.status = receipt.status === 1 ? 'confirmed' : 'failed';
    }
    saveTransactions(); render();
    if (mode === 'onchain' && vaultEntries().length && cursors.size === 0) await loadOlder();
  } catch (error) { if (sequence === refreshSequence) { chainError = errorText(error); vaultState = null; notify(chainError); render(); } }
}
async function loadOlder() {
  if (refreshing || busy) return;
  refreshing = true; const sequence = refreshSequence; render();
  try {
    for (const entry of vaultEntries()) {
      const key = entry.address.toLowerCase(), before = cursors.has(key) ? cursors.get(key) : undefined;
      if (before === null) continue;
      const page = await client.rewardsPage(entry.address, entry.deploymentBlock, before);
      if (sequence !== refreshSequence) return;
      page.cards.forEach(card => liveCards.set(cardKey(card), card)); cursors.set(key, page.nextBefore);
      const previous = scanned.get(key); scanned.set(key, { from: page.from, to: previous?.to ?? page.to });
    }
  } catch (error) { notify(errorText(error)); }
  finally { refreshing = false; render(); }
}
function finishView() {
  game.finishPack(); selectionReady = false; document.body.classList.remove('revealing', 'choice-made');
  $id('result-bar').classList.remove('ready'); $id('again').click(); render();
}
function tickCountdowns() {
  const now = mode === 'preview' ? game.time() : Date.now();
  document.querySelectorAll('[data-countdown]').forEach(element => {
    const remaining = Math.max(0, Number(element.dataset.countdown) - now), seconds = Math.ceil(remaining / 1000);
    element.textContent = remaining ? `${Math.floor(seconds / 3600)}h ${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}m ${String(seconds % 60).padStart(2, '0')}s` : tr('ready');
  });
  document.querySelectorAll('[data-execute-at]').forEach(button => button.disabled = busy || Number(button.dataset.executeAt) > now);
}
function trapFocus(event) {
  if (event.key !== 'Tab') return;
  const container = !$id('confirm-overlay').hidden ? $id('confirm-overlay') : !$id('overlay').hidden ? $id('overlay') : null;
  if (!container) return;
  const items = [...container.querySelectorAll('button:not(:disabled),input,select,textarea,a[href],summary')].filter(element => element.getClientRects().length);
  const first = items[0], last = items.at(-1);
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}
window.addEventListener('eip6963:announceProvider', event => {
  const data = event.detail; if (!data?.provider?.request || !data.info?.uuid) return;
  wallets.set(data.info.uuid, { provider: data.provider, name: String(data.info.name).slice(0, 80), icon: String(data.info.icon||'') });
  if (panel === 'wallet') renderPanel();
});
window.dispatchEvent(new Event('eip6963:requestProvider'));
document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('.brand').onclick = event => { event.preventDefault(); if (panel) closePanel(); if (document.body.classList.contains('revealing')) finishView(); };
  $id('modal-content').addEventListener('submit', event => {
    event.preventDefault();
    const callback = formHandlers.get(event.target.id);
    if (!busy && callback) callback(new FormData(event.target));
  });
  const legacyProviders = window.ethereum?.providers || (window.ethereum ? [window.ethereum] : []);
  legacyProviders.forEach((provider, index) => {
    if (![...wallets.values()].some(wallet => wallet.provider === provider)) wallets.set('browser-' + index, { provider, name: provider.isRabby ? 'Rabby' : provider.isPhantom ? 'Phantom' : provider.isOkxWallet ? 'OKX Wallet' : provider.isTokenPocket ? 'TokenPocket' : provider.isCoinbaseWallet ? 'Coinbase Wallet' : provider.isTrust ? 'Trust Wallet' : provider.isMetaMask ? 'MetaMask' : 'Browser wallet' });
  });
  try { transactions = JSON.parse(localStorage.getItem('prismvia.transactions.v1') || '[]').filter(tx => /^0x[0-9a-f]{64}$/i.test(tx.hash) && Number.isInteger(tx.chainId) && Number.isFinite(tx.at)); } catch { transactions = []; }
  // Legacy prototype hashes are editable demo state, never live wallet data.
  if (location.hash.startsWith('#buddy=')) history.replaceState(null, '', location.pathname + location.search);
  document.querySelectorAll('[data-panel]').forEach(button => button.onclick = () => openPanel(button.dataset.panel));
  document.querySelectorAll('button[data-mode]').forEach(button => button.onclick = () => {
    if (busy || document.body.classList.contains('revealing')) return;
    mode = button.dataset.mode; filter = 'all'; render(); if (mode === 'onchain') refreshLive();
  });
  $id('wallet-button').onclick = () => openPanel('wallet');
  $id('close-panel').onclick = closePanel;
  $id('overlay').onclick = event => { if (event.target.id === 'overlay') closePanel(); };
  $id('confirm-cancel').onclick = () => { confirmation = null; $id('confirm-overlay').hidden = true; if (panel) $id('close-panel').focus(); };
  $id('confirm-accept').onclick = () => { const fn = confirmation; confirmation = null; $id('confirm-overlay').hidden = true; fn?.(); };
  document.addEventListener('keydown', event => { trapFocus(event); if (event.key === 'Escape') { if (!$id('confirm-overlay').hidden) $id('confirm-cancel').click(); else if (panel) closePanel(); } });
  $id('open-trigger').onclick = () => $id('hit').click();
  $id('keep-card').onclick = finishView;
  $id('redeem-current').onclick = () => action(() => {
    const ids = game.s.pending?.cardIds.filter(id => !game.s.cards.find(card => card.id === id).redeemed) || [];
    if (!ids.length) throw Error('usedError'); game.redeemMany(ids); notify(tr('demoSuccess')); render();
  });
  $id('language').onchange = event => {
    lang = event.target.value; const url = new URL(location.href); url.searchParams.set('lang', lang); history.replaceState(null, '', url); render();
  };
  setInterval(tickCountdowns, 1000); render();
});
window.vaultUI = {
  entering() { animationEntering = true; render(); }, idle() { animationEntering = false; render(); },
  prepare() {
    if (mode !== 'preview') throw Error('liveDrawUnavailable');
    const options = game.draw(); selectionReady = false;
    document.body.classList.add('revealing'); document.body.classList.remove('choice-made'); render(); return options.map(visual);
  },
  ready() {
    selectionReady = true; $id('result-bar').classList.add('ready'); render();
    document.querySelectorAll('.scene .card').forEach(element => { element.setAttribute('role', 'button'); element.setAttribute('aria-label', element.querySelector('.name').textContent + ' · ' + tr('chooseTitle')); });
  },
  pick(id) {
    if (!selectionReady || !game.s.pending) return;
    filter = 'all'; openPanel('cards');
    const button = $id('modal-content').querySelector('[data-redeem="' + Number(id) + '"]'); button?.focus();
  },
  error(error) { notify(errorText(error)); render(); },
};
