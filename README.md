# Ledger Reconciliation Service

Transaction batch reconciliation, duplicate/amount/balance discrepancy detection, and SHA-256 hash-chained audit trail verification.

## Integrity Checks
- **DUPLICATE_TRANSACTION:** Detects repeated transaction IDs within a reconciliation batch without double-counting balances.
- **INVALID_AMOUNT:** Flags non-positive or non-finite transaction amounts.
- **BALANCE_MISMATCH:** Flags differences between opening+net transaction balance and reported account balance.
- **Hash-Chained Audit Trail:** Builds and verifies SHA-256 chain integrity across discrepancy records.

## Run Tests & CLI
```bash
npm test
npm run reconcile
```
