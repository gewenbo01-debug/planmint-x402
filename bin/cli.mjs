#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { handleMcpRequest } from "../src/mcp.js";
import {
  auditExecutionPlan,
  calculateDbTco,
  generateIndexDdl,
  generatePlanFixtures,
  getSampleAudit,
  getSampleIndexDdl,
} from "../src/planEngine.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--scan-dir")) {
  const rootDir = path.resolve(getArg("--scan-dir", "."));
  const files = [];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", ".git", ".next", "dist"].includes(ent.name)) continue;
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.(sql|explain|plan\.json)$/i.test(ent.name)) files.push(p);
    }
  }
  if (fs.existsSync(rootDir)) walk(rootDir);
  const sqlOnly = files.filter((f) => /\.sql$/i.test(f)).slice(0, 40).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const out = sqlOnly.trim()
    ? auditExecutionPlan({ sqlText: sqlOnly, environment: "ci-scan-dir" })
    : { ok: true, verdict: "PASS", healthScore: 100, findingsCount: 0, findings: [] };
  console.log(JSON.stringify({ scannedFiles: files.length, ...out }, null, 2));
  if (out.verdict === "BLOCK") process.exitCode = 1;
} else if (args.includes("--audit")) {
  const target = getArg("--audit");
  if (args.includes("--sample") || !target) {
    const out = getSampleAudit("supabase_tenant_seq_scan");
    console.log(JSON.stringify(out, null, 2));
    if (out.verdict === "BLOCK") process.exitCode = 1;
  } else {
    const text = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : target;
    const out = auditExecutionPlan({ planText: text });
    console.log(JSON.stringify(out, null, 2));
    if (out.verdict === "BLOCK") process.exitCode = 1;
  }
} else if (args.includes("--index-ddl")) {
  if (args.includes("--sample")) {
    console.log(JSON.stringify(getSampleIndexDdl("supabase_tenant_seq_scan"), null, 2));
  } else {
    const target = getArg("--index-ddl");
    const text = target && fs.existsSync(target) ? fs.readFileSync(target, "utf8") : target || "";
    console.log(JSON.stringify(generateIndexDdl({ planText: text }), null, 2));
  }
} else if (args.includes("--tco")) {
  console.log(
    JSON.stringify(
      calculateDbTco({
        clusters: Number(getArg("--clusters", "2")),
        monthlyMonitoringSpendUsd: Number(getArg("--apm", "149")),
        monthlyDbComputeUsd: Number(getArg("--compute", "350")),
      }),
      null,
      2
    )
  );
} else if (args.includes("--fixtures")) {
  console.log(JSON.stringify(generatePlanFixtures(), null, 2));
} else {
  console.log(`PlanMint x402 CLI (https://planmint.psyverse.fun)
Usage:
  planmint-x402 --stdio
  planmint-x402 --audit --sample
  planmint-x402 --scan-dir .
  planmint-x402 --index-ddl --sample
  planmint-x402 --tco --clusters 2 --apm 149
`);
}
