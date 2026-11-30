const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const file = path.join(root, 'dist/index.html');
let html = fs.readFileSync(file, 'utf8');
const from = html.indexOf('<body><header'), to = html.indexOf('<main class="stage">');
if (from < 0 || to < 0) throw new Error('Expected page shell missing');
const shell = `<body data-mode="preview">
<header class="topbar">
  <a class="brand" href="./" aria-label="PRISMVIA home"><span class="brand-mark"><span>◈</span></span><span>PRISMVIA<small>GOLDEN COMPANIONS / SERIES 01</small></span></a>
  <div class="mode-switch" role="group" aria-label="Experience mode"><button data-mode="preview" data-copy="preview" class="selected" aria-pressed="true"></button><button data-mode="onchain" data-copy="onchain" aria-pressed="false"></button></div>
  <nav class="nav"><button data-panel="cards" data-copy="cards"></button><button data-panel="vault" data-copy="vault"></button></nav>
  <button class="wallet-connect" id="wallet-button" data-copy="connect"></button>
  <select id="language" class="language-picker" aria-label="Language"><option value="en">EN</option><option value="zh">中文</option><option value="ja">日本語</option><option value="ko">한국어</option></select>
</header>
<div class="mode-indicator" id="mode-note"></div>
<aside class="intro"><div class="eyebrow" data-copy="tag"></div><h2 data-copy="hero"></h2><p data-copy="intro"></p>
  <section class="ritual-box"><h3 data-copy="ritual"></h3><ol><li><span>01</span><b data-copy="step1"></b></li><li><span>02</span><b data-copy="step2"></b></li><li><span>03</span><b data-copy="step3"></b></li></ol></section>
  <div class="rarity-rail"><span class="common" data-copy="common"></span><span class="rare" data-copy="rare"></span><span class="epic" data-copy="epic"></span><span class="ultra" data-copy="ultra"></span></div>
</aside>
<aside class="vault-panel"><div class="panel-kicker"><span>◈</span><h3 data-copy="vault"></h3></div><small id="vault-label"></small><div class="vault-amount" id="treasury"></div><span class="vault-status" id="vault-status"></span><div class="rule-line"></div><div class="money-line"><span data-copy="reserved"></span><b id="reserved"></b></div><div class="money-line"><span data-copy="available"></span><b id="pool"></b></div><button class="vault-link" data-panel="vault" data-copy="details"></button></aside>
<div class="stage-label" id="day"></div>
<section class="bottom-dock"><div class="prepare-bar"><p id="eligibility-hint"></p><button id="open-trigger" class="gold-btn primary-open"></button><p class="cost-hint" id="cost-hint"></p></div><div class="result-bar" id="result-bar"><div id="choice-prompt"><h2 id="choice-title"></h2><p id="choice-hint"></p></div><div id="selected-reward" hidden><p data-copy="locked"></p><h2 id="card-reward"></h2><div class="result-actions"><button class="outline-btn" id="keep-card" data-copy="keep"></button><button class="gold-btn" id="redeem-current" data-copy="demoRedeem"></button></div></div></div></section>
<footer class="bottom-status"><span data-copy="footer"></span><nav><button data-panel="activity" data-copy="activity"></button><button data-panel="admin" data-copy="tools"></button><button data-panel="rules" data-copy="rules"></button></nav></footer>
<div class="tx-banner" id="tx-banner" hidden role="status"><i class="spinner"></i><span id="tx-progress"></span></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div class="overlay" id="overlay" hidden><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title"></h2><button id="close-panel" aria-label="Close">×</button></div><div id="modal-content"></div></section></div>
<div class="overlay confirm-overlay" id="confirm-overlay" hidden><section class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description"><h2 id="confirm-title"></h2><p id="confirm-description"></p><div class="panel-actions"><button class="outline-btn" id="confirm-cancel"></button><button class="gold-btn" id="confirm-accept"></button></div></section></div>
<h1 class="sr">PRISMVIA · Golden companions collectible vault</h1>
`;
html = html.slice(0, from) + shell + html.slice(to);
html = html.replace('<link rel="stylesheet" href="buddy.css">', '<link rel="stylesheet" href="buddy.css"><link rel="stylesheet" href="experience.css">');
html = html.replace('<script src="buddy-engine.js"></script><script src="buddy-ui.js"></script>', '<script src="vendor/ethers.umd.min.js"></script><script src="app-config.js"></script><script src="vault-abi.js"></script><script src="experience-engine.js"></script><script src="vault-client.js"></script><script src="app-copy.js"></script><script src="card-names.js"></script><script src="app-ui.js"></script>');
html = html.replace('PRISMVIA: collectible wonders, beautiful discoveries and a vault that grows with you.', 'PRISMVIA: open a pack, choose a golden companion, and explore a transparent BNB reward vault.');
fs.writeFileSync(file, html);
