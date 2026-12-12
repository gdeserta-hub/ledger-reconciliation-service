const fs = require("fs");
const path = require("path");
const { reconcileLedger } = require("./reconciler");

function runCli(argv = process.argv.slice(2)) {
  const inputArg = argv.find((a) => a.startsWith("--input="));
  const outArg = argv.find((a) => a.startsWith("--out="));
  const inputPath = inputArg ? inputArg.split("=")[1] : path.join(__dirname, "../data/sample-ledger-batch.json");
  const raw = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  const report = reconcileLedger(raw);
  console.log("Batch: " + report.batchId + " | Reconciled: " + report.reconciled + " | Discrepancies: " + report.totalDiscrepancies + " | ChainValid: " + report.auditChainValid);
  for (const d of report.discrepancies) {
    console.log("[" + d.severity.toUpperCase() + "] " + d.code + " | acc=" + (d.accountId || "-") + " tx=" + (d.txId || "-") + " | " + d.detail);
  }
  if (outArg) {
    const outPath = outArg.split("=")[1];
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n");
    console.log("Exported JSON report to " + outPath);
  }
  return report;
}

if (require.main === module) { runCli(); }

module.exports = { runCli };
