import { describe, expect, it } from "vitest";
import { reconcileLedger, buildAuditChain, verifyAuditChain } from "../src/reconciler.js";

describe("Ledger Reconciliation Service", () => {
  it("detects duplicate transactions and balance mismatches with valid audit chain", () => {
    const report = reconcileLedger({
      batchId: "b-1",
      accounts: [{ accountId: "acc-1", openingBalance: 1000, reportedBalance: 1800 }],
      transactions: [
        { txId: "t-1", accountId: "acc-1", type: "credit", amount: 500 },
        { txId: "t-1", accountId: "acc-1", type: "credit", amount: 500 }
      ]
    });
    expect(report.reconciled).toBe(false);
    const codes = report.discrepancies.map((d) => d.code);
    expect(codes).toContain("DUPLICATE_TRANSACTION");
    expect(codes).toContain("BALANCE_MISMATCH");
    expect(report.auditChainValid).toBe(true);
  });

  it("flags invalid amounts and detects tampered audit chain entries", () => {
    const report = reconcileLedger({
      batchId: "b-2",
      accounts: [{ accountId: "acc-1", openingBalance: 1000, reportedBalance: 1000 }],
      transactions: [{ txId: "t-bad", accountId: "acc-1", type: "debit", amount: -100 }]
    });
    expect(report.discrepancies.some((d) => d.code === "INVALID_AMOUNT")).toBe(true);
    const chain = buildAuditChain([{ code: "BALANCE_MISMATCH", detail: "test" }]);
    expect(verifyAuditChain(chain)).toBe(true);
    chain[0].entry.detail = "tampered";
    expect(verifyAuditChain(chain)).toBe(false);
  });
});
