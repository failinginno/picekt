const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { ethers } = require('ethers');
const ganache = require('ganache');
const artifact = require('./fixtures/RewardVault.json');
const { VaultClient } = require('../dist/vault-client.js');
let rpc, provider, owner, issuer, alice, bob, vault, raw, client, config;
const send = async promise => (await promise).wait();
const id = ethers.id;
class BrowserWallet extends EventEmitter {
  constructor() { super(); this.index = 2; this.chain = 1337; this.reject = false; }
  async request(request) {
    if (request.method === 'eth_accounts' || request.method === 'eth_requestAccounts') {
      if (this.reject && request.method === 'eth_requestAccounts') throw Object.assign(Error('Rejected'), { code: 4001 });
      return [(await rpc.request({ method: 'eth_accounts', params: [] }))[this.index]];
    }
    if (request.method === 'eth_chainId') return '0x' + this.chain.toString(16);
    if (request.method === 'wallet_switchEthereumChain') { this.chain = Number(BigInt(request.params[0].chainId)); this.emit('chainChanged', request.params[0].chainId); return null; }
    return rpc.request(request);
  }
  select(index) { this.index = index; this.emit('accountsChanged', []); }
}
beforeEach(async () => {
  rpc = ganache.provider({ logging: { quiet: true }, chain: { chainId: 1337 }, wallet: { deterministic: true } });
  provider = new ethers.BrowserProvider(rpc, undefined, { cacheTimeout: -1 }); provider.pollingInterval = 10;
  [owner, issuer, alice, bob] = await Promise.all([0, 1, 2, 3].map(index => provider.getSigner(index)));
  vault = await new ethers.ContractFactory(artifact.abi, artifact.bytecode, owner).deploy(owner.address, issuer.address);
  await vault.waitForDeployment();
  await send(owner.sendTransaction({ to: await vault.getAddress(), value: ethers.parseEther('1') }));
  config = { chainId: 1337, vaultAddress: await vault.getAddress(), deploymentBlock: 0, chainName: 'Local test', rpcUrl: 'http://localhost', explorerUrl: 'https://testnet.bscscan.com' };
  raw = new BrowserWallet(); client = new VaultClient(config, ethers, artifact.abi);
  await client.connect(raw); client.provider.pollingInterval = 10;
});
afterEach(async () => { client?.disconnect(); provider?.destroy(); await rpc?.disconnect(); });
async function reward(label = 'card') {
  await send(vault.connect(issuer).reserveReward(id(label), alice.address, ethers.parseEther('0.1')));
  return client.reward(id(label));
}

test('connects EIP-1193 wallet and reads real deployed vault accounting', async () => {
  const wallet = await client.wallet(); assert.equal(wallet.account, alice.address); assert.equal(wallet.correctChain, true);
  const snapshot = await client.snapshot(); assert.equal(snapshot.balance, ethers.parseEther('1')); assert.equal(snapshot.reserved, 0n); assert.equal(snapshot.owner, owner.address);
});
test('discovers funded rewards from events, redeems via wallet, and rejects duplicate claims', async () => {
  await reward();
  const page = await client.rewardsPage(config.vaultAddress);
  assert.equal(page.cards.length, 1); assert.equal(page.cards[0].amount, ethers.parseEther('0.1'));
  let txHash;
  const result = await client.claim(page.cards[0], null, hash => txHash = hash);
  assert.match(txHash, /^0x[0-9a-f]{64}$/i); assert.equal(result.receipt.status, 1); assert.equal(result.reward.redeemed, true);
  await assert.rejects(client.claim(page.cards[0]), /usedError/);
  assert.equal(await vault.totalReserved(), 0n);
});
test('claimTo sends BNB to the beneficiary-selected recipient', async () => {
  const card = await reward(), before = BigInt(await rpc.request({ method: 'eth_getBalance', params: [bob.address, 'latest'] }));
  await client.claim(card, bob.address);
  const after = BigInt(await rpc.request({ method: 'eth_getBalance', params: [bob.address, 'latest'] }));
  assert.equal(after - before, ethers.parseEther('0.1'));
});
test('preview cards, other beneficiaries, wrong IDs, and zero vault addresses cannot trigger real payouts', async () => {
  const card = await reward();
  await assert.rejects(client.claim({ ...card, source: 'preview' }), /previewNotReal/);
  await assert.rejects(client.reward('bad-id'), /rewardIdError/);
  await assert.rejects(client.reward(id('missing')), /unknownReward/);
  raw.select(3);
  await assert.rejects(client.reward(card.id), /notBeneficiary/);
  assert.throws(() => client.address(ethers.ZeroAddress), /addressError/);
});
test('wrong network blocks reads and writes; switching clears the error', async () => {
  raw.chain = 1;
  await assert.rejects(client.snapshot(), /wrongNetwork/);
  await client.switchNetwork(); client.provider.pollingInterval = 10;
  assert.equal((await client.wallet()).correctChain, true);
  assert.equal((await client.snapshot()).free, ethers.parseEther('1'));
});
test('non-owner cannot manage vault; owner can pause and existing rewards remain claimable', async () => {
  const card = await reward();
  await assert.rejects(client.admin('setAllocationsPaused', [true]), /unauthorized/);
  raw.select(0); await client.admin('setAllocationsPaused', [true]);
  assert.equal((await client.snapshot()).paused, true);
  raw.select(2); await client.claim(card);
  assert.equal((await client.reward(card.id)).redeemed, true);
});
test('frontend migration calls preserve reserves and old-vault redemption after moving surplus', async () => {
  const card = await reward(); raw.select(0);
  await client.admin('scheduleMigration', [bob.address, 'Test migration']);
  assert.equal((await client.snapshot()).migration.target, bob.address);
  await assert.rejects(client.admin('executeMigration'));
  await rpc.request({ method: 'evm_increaseTime', params: [172800] }); await rpc.request({ method: 'evm_mine', params: [] });
  await client.admin('executeMigration');
  assert.equal((await client.snapshot()).balance, ethers.parseEther('0.1'));
  assert.equal((await client.snapshot()).retired, true);
  raw.select(2); await client.claim(card);
  assert.equal((await client.snapshot()).balance, 0n);
});
test('deposit sends native BNB only to configured vault and arbitrary admin methods are rejected', async () => {
  await client.deposit('0.02');
  assert.equal((await client.snapshot()).balance, ethers.parseEther('1.02'));
  await assert.rejects(client.deposit('0'), /amountError/);
  await assert.rejects(client.admin('reserveReward', []), /unauthorized/);
});
test('wallet cancellation and disconnect do not create a fake connected account', async () => {
  client.disconnect(); raw.reject = true;
  await assert.rejects(client.connect(raw), error => error.code === 4001);
  assert.equal(await client.wallet(), null);
  client.disconnect(); assert.equal(await client.wallet(), null);
  assert.equal(raw.listenerCount('accountsChanged'), 0);
});

test('replaced successful transactions use replacement receipt; cancellation is not a success', async () => {
  const receipt = { status: 1 }, replacement = { hash: id('replacement') };
  let hash;
  const tx = { wait: async () => { throw { code: 'TRANSACTION_REPLACED', cancelled: false, receipt, replacement }; } };
  assert.equal(await client.waitForTransaction(tx, value => hash = value), receipt);
  assert.equal(hash, replacement.hash);
  await assert.rejects(client.waitForTransaction({ wait: async () => { throw { code: 'TRANSACTION_REPLACED', cancelled: true }; } }, () => {}));
});

test('provider disconnect clears account, provider and event listeners', async () => {
  raw.emit('disconnect', { code: 4900 });
  assert.equal(client.account, null);
  assert.equal(await client.wallet(), null);
  assert.equal(raw.listenerCount('disconnect'), 0);
});
