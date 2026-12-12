const crypto = require("crypto");

function hashEntry(entry, prevHash) {
  const payload = JSON.stringify({ entry, prevHash });
  return crypto.createHash("sha256").update(payload).digest("hex");
}

function buildAuditChain(entries) {
  let prevHash = "GENESIS";
  return entries.map((entry, idx) => {
    const hash = hashEntry(entry, prevHash);
    const node = { index: idx, entry, prevHash, hash };
    prevHash = hash;
    return node;
  });
}

function verifyAuditChain(chain) {
  if (!Array.isArray(chain)) return false;
  let prevHash = "GENESIS";
  for (let i = 0; i < chain.length; i++) {
    const node = chain[i];
    if (!node || node.index !== i || node.prevHash !== prevHash) return false;
    if (hashEntry(node.entry, prevHash) !== node.hash) return false;
    prevHash = node.hash;
  }
  return true;
}

function reconcileLedger(batch) {
  if (!batch || typeof batch !== "object") {
    throw new Error("Ledger batch must be an object");
  }
  const accounts = Array.isArray(batch.accounts) ? batch.accounts : [];
  const transactions = Array.isArray(batch.transactions) ? batch.transactions : [];
  const discrepancies = [];
  const seenTxIds = new Set();
  const deltaByAccount = new Map();

  for (const tx of transactions) {
    if (!tx || typeof tx.amount !== "number" || !Number.isFinite(tx.amount) || tx.amount <= 0) {
      discrepancies.push({
        code: "INVALID_AMOUNT",
        severity: "high",
        txId: tx ? tx.txId || null : null,
        accountId: tx ? tx.accountId || null : null,
        detail: "Transaction amount must be a positive finite number"
      });
      continue;
    }
    if (tx.txId) {
      if (seenTxIds.has(tx.txId)) {
        discrepancies.push({
          code: "DUPLICATE_TRANSACTION",
          severity: "high",
          txId: tx.txId,
          accountId: tx.accountId || null,
          detail: "Duplicate transaction ID encountered in batch"
        });
        continue;
      }
      seenTxIds.add(tx.txId);
    }
    const currentDelta = deltaByAccount.get(tx.accountId) || 0;
    const signedAmount = tx.type === "debit" ? -tx.amount : tx.amount;
    deltaByAccount.set(tx.accountId, currentDelta + signedAmount);
  }

  for (const acc of accounts) {
    const opening = Number(acc.openingBalance) || 0;
    const computedBalance = opening + (deltaByAccount.get(acc.accountId) || 0);
    const reported = Number(acc.reportedBalance) || 0;
    if (computedBalance !== reported) {
      discrepancies.push({
        code: "BALANCE_MISMATCH",
        severity: "critical",
        txId: null,
        accountId: acc.accountId,
        detail: "Computed balance " + computedBalance + " differs from reported balance " + reported
      });
    }
  }

  const auditChain = buildAuditChain(discrepancies);
  return {
    batchId: batch.batchId || "unnamed-batch",
    reconciled: discrepancies.length === 0,
    totalDiscrepancies: discrepancies.length,
    discrepancies,
    auditChain,
    auditChainValid: verifyAuditChain(auditChain)
  };
}

module.exports = { reconcileLedger, buildAuditChain, verifyAuditChain };
