# BNB BUDDIES — active mechanism revision
buildStage: whitebox; targetRuntime: browser; testedRuntime: Windows / Codex in-app Chromium.

User-approved: coherent yellow/black original mascot merchandising IP; hold tokens for daily tiered card draws; cards redeem BNB funded by settled trading tax. Previous keys/shards/energy gameplay is superseded.

- 1M/5M/10M snapshot holdings: 1/3/5 daily draws. Demo parameters; live thresholds await token supply.
- Budget: 20% of free balance at next day snapshot; reservation separate from balance.
- Common/Rare/Legendary odds:70/25/5%; payout caps0.5/1/3% daily opening budget; funded budget bounds every draw.
- Draw: commit reward and reservation atomically, increase daily usage.
- Redeem: destroy card right and debit balance atomically once; holding qualification not required for an existing claim.
- Snapshot locks qualification and rejects balance shifting during the day. Live continuous-holding validation is unimplemented.
- All BNB, holdings and dates are explicitly simulated. No actual treasury contract, taxes or redemption deployed.

Verification: node tests/buddy.test.cjs. Covers tier caps, qualification transitions, no double draw/claim, persisted claims, next-day tax budget, 100-day reserve invariants. Browser observed first draw reserves0.000100, balance0.100000; redeem gives balance0.099900/reserved0/received0.000100; inventory prevents a second claim.
Not verified: human retention, economic sustainability, actual wallets or chain behavior. In this local one-wallet model, 20% budget is not an estimate of returns or profitability.

## Five-to-one correction
Each opening presents five distinct cards using original fan-out animation. Player clicks one, other four exit; selected card centers and reveals redemption action. Only one collected asset per pack. Pending candidates and maximum reserve commit when opening, only the chosen liability persists after selection. Unused reservation is refunded to the same-day budget; prior-day pending releases return to free balance without altering the new-day budget. Weight-based candidate sampling is without replacement; final outcomes are affected by visible choice. Tests: tests/buddy-choice.test.cjs. Browser:5 selectable cards observed, cloned pending recovered without quota change, selecting Street Buddy left1 rendered card and increased collection from2 to3. Original user page left at five-card choice.
