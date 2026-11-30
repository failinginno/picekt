# Finite funded rounds

500K tokens buys five cards, all owned. Reward basis is the initial round budget; ratios are 5/8/12/20/30 percent.
All inventory liabilities are pre-funded. Every draw moves value from undrawn inventory reserves to owned-card reserves;
total reserve does not decrease until payout or removal of undrawn inventory at a publicly recorded round close.

Invariant: vault balance >= unredeemed issued cards + undrawn round reward liability.
Never price a previously issued card against a later round's budget or the live vault balance.
No token deduction on exhaustion, pause, insufficient tokens, or retired issuance.
Persist the full issued pack so reload cannot reroll or charge twice.

Administrator may set budget and counts. Sum(count[tier] * floor(budget * ratio[tier] / 100)) <= budget.
Budget must fit the current unreserved balance. One open round at a time.
Closing releases only undrawn inventory and never cancels owned rewards, including a pack still being viewed.
Migration requires the round to close first and still protects issued liabilities.

The default ten-card visual round is 6/1/1/1/1, with odds 60/10/10/10/10 percent for the next card.
Do not label that as strictly descending rarity or reuse earlier 90/8/1.8/0.19/0.01 probabilities.
Minimum payout 5 percent bounds each round to 20 cards; extremely rare tiers cannot appear in every small round.

The currently shipped round enforcement is browser PREVIEW CODE, not the deployed RewardVault.
RewardVault only accounts for registered payouts; it does not reserve finite-round inventory.
Production requires a separate reviewed round/draw settlement implementation before taking any token payments.
