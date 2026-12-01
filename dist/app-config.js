/* Public mainnet addresses. No signing secrets belong in this file. */
window.PRISMVIA_CONFIG = Object.freeze({
  officialXUrl: 'https://x.com/AURIPACT',
  chainId: 56,
  chainName: 'BNB Smart Chain Mainnet',
  explorerUrl: 'https://bscscan.com',
  rpcUrl: 'https://bsc-rpc.publicnode.com',
  // Set only after deploying and verifying RewardVault. Never use a placeholder address.
  vaultAddress: '0x5315714F8a8B2A9e163A533ebAB028f7397C40F9',
  paymentRecipient: '0x6262F9C73C2d0D1Fcb88AD284dA2E08D24F69b5D',
  tokenAddress: '0x663185fe44506A15A78e790379740b77F6017777',
  // A unified Node deployment serves /api on the same origin. A static-only mirror stays disabled.
  drawApiUrl: '.',
  deploymentBlock: 136605627,
  // Keep old deployments here so users can redeem old cards after migration.
  legacyVaults: [],
  // Paid draw settlement/randomness are not part of this payout vault.
});
