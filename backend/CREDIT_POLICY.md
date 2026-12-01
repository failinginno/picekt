# Credit allocation v2

Confirmed vault inflows accumulate; each completed 0.05 BNB creates 20 total credits. The block before the deposit crossing the threshold supplies the immutable eligibility snapshot. At least 10,000 tokens are required. Zero, dead, token, vault and all addresses with contract code at that block are excluded.

Eligible EOAs are ordered by descending balance, then ascending lowercase address for ties. Top ten receive one credit per funding batch. The rest of the budget (including unused guarantees if fewer than ten qualify) is split across ALL eligible wallets using their combined eligible holdings as denominator. Integer rounding stays unissued. If there are no eligible holders, that batch has no recipients.

Transfer logs discover candidate holders, but historical balanceOf and getCode determine eligibility. Persisted per-event allocations prevent later transfers and repeat requests from changing awards. Holder indexing is chunked and fails closed while catching up. Funding carry and event allocations commit atomically.

Existing funding rows with NULL allocation continue their original total-supply formula; existing balances, spent credits, orders and reserved rewards remain intact. Already indexed funding is never reprocessed by v2.

No contract deployment or signing-key change is needed. BNB reward percentages and rarity odds remain unchanged. The entrance animation never calls draw or credit APIs.
