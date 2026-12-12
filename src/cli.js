const fs = require("fs");
const path = require("path");
const { reconcileLedger } = require("./reconciler");

function toCsv(discrepancies) {
  const header = "code,severity,accountId,txId,detail";
  const esc = (v) => "\"" + String(v ?? "").replace(/"/g, "\"\"") + "\"";
  const rows = discrepancies.map((d) => [esc(d.code), esc(d.severity), esc(d.accountId), esc(d.txId), esc(d.detail)].join(","));
  return [header, ...rows].join("\n") + "\n";
}

function runCli(argv = process.argv.slice(2)) {
  const inputArg = argv.find((a) => a.startsWith("--input="));
  const formatArg = argv.find((a) => a.startsWith("--format="));
  const outArg = argv.find((a) => a.startsWith("--out="));
  const inputPath = inputArg ? inputArg.split("=")[1] : path.join(__dirname, "../data/sample-ledger-batch.json");
  const format = formatArg ? formatArg.split("=")[1] : "json";
  const raw = JSON.parse(fs.readFileSync(inputPath, "utf8"));
  const report = reconcileLedger(raw);
  console.log("Batch: " + report.batchId + " | Reconciled: " + report.reconciled + " | Discrepancies: " + report.totalDiscrepancies + " | ChainValid: " + report.auditChainValid);
  for (const d of report.discrepancies) {
    console.log("[" + d.severity.toUpperCase() + "] " + d.code + " | acc=" + (d.accountId || "-") + " tx=" + (d.txId || "-") + " | " + d.detail);
  }
  if (outArg) {
    const outPath = outArg.split("=")[1];
    const content = format === "csv" ? toCsv(report.discrepancies) : JSON.stringify(report, null, 2) + "\n";
    fs.writeFileSync(outPath, content);
    console.log("Exported " + format.toUpperCase() + " report to " + outPath);
  }
  return report;
}

if (require.main === module) { runCli(); }

module.exports = { runCli, toCsv };
