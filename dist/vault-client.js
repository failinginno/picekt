(function (root) {
  'use strict';
  class VaultClient {
    constructor(config, ethers, abi, onChange = () => {}) {
      this.config = config; this.ethers = ethers; this.abi = abi; this.onChange = onChange;
      this.raw = null; this.provider = null; this.account = null; this.epoch = 0;
      this.accountsChanged = () => { this.epoch++; this.account = null; this.onChange(); };
      this.chainChanged = () => { this.epoch++; this.account = null; this.provider?.destroy(); this.provider = this.makeProvider(); this.onChange(); };
      this.disconnected = () => { this.disconnect(); this.onChange(); };
    }
    makeProvider() { return new this.ethers.BrowserProvider(this.raw, undefined, { cacheTimeout: -1, pollingInterval: 1000 }); }
    address(value) {
      try { const address = this.ethers.getAddress(value); if (address === this.ethers.ZeroAddress) throw Error(); return address; }
      catch { throw Error('addressError'); }
    }
    configured() { try { return !!this.address(this.config.vaultAddress); } catch { return false; } }
    async connect(raw) {
      if (!raw?.request) throw Error('noWallet');
      this.disconnect(); this.raw = raw; this.provider = this.makeProvider();
      raw.on?.('accountsChanged', this.accountsChanged); raw.on?.('chainChanged', this.chainChanged);
      raw.on?.('disconnect', this.disconnected);
      try {
        const accounts = await raw.request({ method: 'eth_requestAccounts' });
        this.account = accounts[0] ? this.address(accounts[0]) : null; this.epoch++; return this.wallet();
      } catch (error) { this.disconnect(); throw error; }
    }
    disconnect() {
      this.raw?.removeListener?.('accountsChanged', this.accountsChanged);
      this.raw?.removeListener?.('chainChanged', this.chainChanged);
      this.raw?.removeListener?.('disconnect', this.disconnected);
      this.provider?.destroy(); this.raw = null; this.provider = null; this.account = null; this.epoch++;
    }
    async wallet() {
      if (!this.raw) return null;
      const [accounts, chain] = await Promise.all([
        this.raw.request({ method: 'eth_accounts' }), this.raw.request({ method: 'eth_chainId' }),
      ]);
      this.account = accounts[0] ? this.address(accounts[0]) : null;
      const chainId = Number(BigInt(chain));
      const balance = this.account ? BigInt(await this.raw.request({ method: 'eth_getBalance', params: [this.account, 'latest'] })) : 0n;
      return { account: this.account, chainId, balance, correctChain: chainId === this.config.chainId };
    }
    async requireContext() {
      const wallet = await this.wallet();
      if (!wallet?.account) throw Error('connectFirst');
      if (!wallet.correctChain) throw Error('wrongNetwork');
      return wallet;
    }
    async switchNetwork() {
      if (!this.raw) throw Error('connectFirst');
      const chainId = '0x' + this.config.chainId.toString(16);
      try { await this.raw.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] }); }
      catch (error) {
        if (Number(error.code) !== 4902) throw error;
        await this.raw.request({ method: 'wallet_addEthereumChain', params: [{
          chainId, chainName: this.config.chainName,
          nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
          rpcUrls: [this.config.rpcUrl], blockExplorerUrls: [this.config.explorerUrl],
        }] });
        await this.raw.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] });
      }
      this.provider?.destroy(); this.provider = this.makeProvider(); this.epoch++;
      return this.wallet();
    }
    async contract(address = this.config.vaultAddress) {
      await this.requireContext(); address = this.address(address);
      if ((await this.provider.getCode(address)) === '0x') throw Error('noContract');
      return new this.ethers.Contract(address, this.abi, this.provider);
    }
    async snapshot(address = this.config.vaultAddress) {
      const contract = await this.contract(address), blockTag = await this.provider.getBlockNumber();
      const opts = { blockTag };
      const [balance, reserved, owner, issuer, paused, retired, migration, pendingIssuer, issuerChangeAt, pendingOwner] = await Promise.all([
        this.provider.getBalance(contract.target, blockTag), contract.totalReserved(opts), contract.owner(opts), contract.issuer(opts),
        contract.allocationsPaused(opts), contract.retired(opts), contract.pendingMigration(opts), contract.pendingIssuer(opts),
        contract.issuerChangeAt(opts), contract.pendingOwner(opts),
      ]);
      if (reserved > balance) throw Error('invalidVault');
      return { address: contract.target, balance, reserved, free: balance - reserved, owner, issuer, paused, retired,
        migration: migration.target === this.ethers.ZeroAddress ? null : { target: migration.target, at: Number(migration.executableAt) * 1000 },
        pendingIssuer, issuerChangeAt: Number(issuerChangeAt) * 1000, pendingOwner, blockNumber: blockTag };
    }
    async reward(rewardId, vaultAddress = this.config.vaultAddress) {
      if (!/^0x[0-9a-fA-F]{64}$/.test(rewardId) || rewardId === this.ethers.ZeroHash) throw Error('rewardIdError');
      const wallet = await this.requireContext(), contract = await this.contract(vaultAddress);
      const reward = await contract.rewards(rewardId);
      if (reward.amount === 0n) throw Error('unknownReward');
      if (reward.beneficiary.toLowerCase() !== wallet.account.toLowerCase()) throw Error('notBeneficiary');
      return { source: 'chain', id: rewardId, vaultAddress: contract.target, chainId: this.config.chainId,
        beneficiary: reward.beneficiary, amount: reward.amount, redeemed: reward.claimed };
    }
    async rewardsPage(vaultAddress, deploymentBlock = 0, before = null) {
      const wallet = await this.requireContext(), contract = await this.contract(vaultAddress);
      const latest = before ?? await this.provider.getBlockNumber();
      const floor = Math.max(0, deploymentBlock), from = Math.max(floor, latest - 1999);
      if (latest < floor) return { cards: [], nextBefore: null };
      const logs = await contract.queryFilter(contract.filters.RewardReserved(null, wallet.account), from, latest);
      const unique = [...new Set(logs.map(log => log.args.rewardId))];
      const cards = [];
      // Bound concurrency for wallet RPCs. Do not infer payout status from browser storage.
      for (let i = 0; i < unique.length; i += 8) cards.push(...await Promise.all(unique.slice(i, i + 8).map(rewardId => this.reward(rewardId, vaultAddress))));
      return { cards, nextBefore: from > floor ? from - 1 : null, from, to: latest };
    }
    async claim(card, recipient, onSubmitted = () => {}) {
      if (card.source !== 'chain' || card.chainId !== this.config.chainId) throw Error('previewNotReal');
      const wallet = await this.requireContext(), epoch = this.epoch;
      const current = await this.reward(card.id, card.vaultAddress);
      if (current.redeemed) throw Error('usedError');
      const contract = await this.contract(card.vaultAddress), signer = await this.provider.getSigner(wallet.account);
      if (epoch !== this.epoch) throw Error('contextChanged');
      const target = recipient ? this.address(recipient) : wallet.account;
      if (target.toLowerCase() === contract.target.toLowerCase()) throw Error('addressError');
      const tx = recipient ? await contract.connect(signer).claimTo(card.id, target) : await contract.connect(signer).claim(card.id);
      onSubmitted(tx.hash);
      const receipt = await this.waitForTransaction(tx, onSubmitted);
      if (!receipt || receipt.status !== 1) throw Error('txFailed');
      return { receipt, reward: await this.reward(card.id, card.vaultAddress), account: wallet.account };
    }
    async admin(action, args = [], onSubmitted = () => {}) {
      const wallet = await this.requireContext(), epoch = this.epoch, state = await this.snapshot();
      const allowed = ['setAllocationsPaused', 'scheduleMigration', 'cancelMigration', 'executeMigration',
        'scheduleIssuerChange', 'cancelIssuerChange', 'executeIssuerChange', 'transferOwnership', 'acceptOwnership'];
      if (!allowed.includes(action)) throw Error('unauthorized');
      const authorized = action === 'acceptOwnership' ? state.pendingOwner : state.owner;
      if (authorized.toLowerCase() !== wallet.account.toLowerCase()) throw Error('unauthorized');
      if (['scheduleMigration', 'scheduleIssuerChange', 'transferOwnership'].includes(action)) {
        args[0] = this.address(args[0]);
        if (args[0].toLowerCase() === state.address.toLowerCase()) throw Error('addressError');
      }
      if (action === 'scheduleMigration' && !args[1]?.trim()) throw Error('reasonError');
      const contract = await this.contract(), signer = await this.provider.getSigner(wallet.account);
      if (epoch !== this.epoch) throw Error('contextChanged');
      const tx = await contract.connect(signer)[action](...args); onSubmitted(tx.hash);
      const receipt = await this.waitForTransaction(tx, onSubmitted);
      if (!receipt || receipt.status !== 1) throw Error('txFailed');
      return receipt;
    }
    async deposit(value, onSubmitted = () => {}) {
      const wallet = await this.requireContext(), epoch = this.epoch;
      const amount = this.ethers.parseEther(value);
      if (amount <= 0n) throw Error('amountError');
      const contract = await this.contract(), signer = await this.provider.getSigner(wallet.account);
      if (epoch !== this.epoch) throw Error('contextChanged');
      const tx = await signer.sendTransaction({ to: contract.target, value: amount }); onSubmitted(tx.hash);
      const receipt = await this.waitForTransaction(tx, onSubmitted); if (!receipt || receipt.status !== 1) throw Error('txFailed'); return receipt;
    }
    async waitForTransaction(tx, onSubmitted) {
      try { return await tx.wait(); }
      catch (error) {
        if (error.code === 'TRANSACTION_REPLACED' && !error.cancelled && error.receipt?.status === 1) {
          onSubmitted(error.replacement.hash); return error.receipt;
        }
        throw error;
      }
    }
  }
  const api = { VaultClient };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PrismWallet = api;
})(typeof window !== 'undefined' ? window : globalThis);
