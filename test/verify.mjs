import assert from "node:assert/strict";
import http from "node:http";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SAMPLE_FAST_JSON,
  SAMPLE_FAST_SQL,
  SAMPLE_NESTED_LOOP_JSON,
  SAMPLE_NESTED_LOOP_SQL,
  SAMPLE_SORT_SPILL_SQL,
  SAMPLE_SORT_SPILL_TEXT,
  SAMPLE_SUPABASE_JSON_PLAN,
  SAMPLE_SUPABASE_SQL,
  auditExecutionPlan,
  calculateDbTco,
  generateIndexDdl,
  parseExplainPlan,
} from "../src/planEngine.js";
import { PAY_TO_ADDRESS, PRICING } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import { buildZipBuffer, evaluateTransferReceipt, signKitToken, verifyKitToken } from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

// 1. JSON & Text EXPLAIN ANALYZE parser tests
{
  const j = parseExplainPlan(SAMPLE_SUPABASE_JSON_PLAN);
  assert.equal(j.ok, true);
  assert.equal(j.format, "json");
  assert.equal(j.nodes.length, 3);

  const t = parseExplainPlan(SAMPLE_SORT_SPILL_TEXT);
  assert.equal(t.ok, true);
  assert.equal(t.format, "text");
  assert.ok(t.nodes.some((n) => /Seq Scan/i.test(n.nodeType)));
  assert.ok(t.nodes.some((n) => /Disk/i.test(n.sortSpaceType)));
}

// 2. Deterministic rule detection & CREATE INDEX CONCURRENTLY DDL generation
{
  const audit = auditExecutionPlan({ planText: SAMPLE_SUPABASE_JSON_PLAN, sqlText: SAMPLE_SUPABASE_SQL });
  assert.equal(audit.verdict, "BLOCK");
  assert.ok(audit.findings.some((f) => f.ruleId === "PLN-01"));
  assert.ok(audit.findings.some((f) => f.ruleId === "PLN-02"));
  assert.ok(audit.findings.some((f) => f.ruleId === "PLN-03"));
  assert.ok(audit.recommendedSql.some((s) => s.includes("CREATE INDEX CONCURRENTLY")));
  assert.ok(audit.recommendedSql.some((s) => s.includes("ANALYZE public.invoices")));

  const sortAudit = auditExecutionPlan({ planText: SAMPLE_SORT_SPILL_TEXT, sqlText: SAMPLE_SORT_SPILL_SQL });
  assert.ok(sortAudit.findings.some((f) => f.ruleId === "PLN-07"));
  assert.ok(sortAudit.recommendedSql.some((s) => s.includes("SET LOCAL work_mem")));

  const nlAudit = auditExecutionPlan({ planText: SAMPLE_NESTED_LOOP_JSON, sqlText: SAMPLE_NESTED_LOOP_SQL });
  assert.equal(nlAudit.verdict, "BLOCK");
  assert.ok(nlAudit.findings.some((f) => f.ruleId === "PLN-05"));
  assert.ok(nlAudit.findings.some((f) => f.ruleId === "PLN-08"));

  const fastAudit = auditExecutionPlan({ planText: SAMPLE_FAST_JSON, sqlText: SAMPLE_FAST_SQL });
  assert.equal(fastAudit.verdict, "PASS");
  assert.equal(fastAudit.healthScore, 100);

  const ddl = generateIndexDdl({ planText: SAMPLE_SUPABASE_JSON_PLAN, sqlText: SAMPLE_SUPABASE_SQL });
  assert.ok(ddl.migrationSql.includes("CREATE INDEX CONCURRENTLY"));
}

// 3. TCO & ZIP / Token / On-chain receipt verification
{
  const tco = calculateDbTco({ clusters: 2, monthlyMonitoringSpendUsd: 149, monthlyDbComputeUsd: 350 });
  assert.equal(tco.annualSaasTaxSavedUsd, 3576);
  assert.ok(tco.totalFirstYearNetSavingsUsd > 5000);

  const zip = buildZipBuffer();
  assert.equal(zip.slice(0, 2).toString(), "PK");

  const tok = signKitToken({ txHash: "0x" + "a".repeat(64), chain: "base", symbol: "USDC", amountUsd: 19 });
  const v = verifyKitToken(tok);
  assert.equal(v.valid, true);

  const receipt = {
    status: "0x1",
    transactionHash: "0x" + "b".repeat(64),
    logs: [
      {
        address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x" + "0".repeat(24) + "1".repeat(40),
          "0x" + "0".repeat(24) + PAY_TO_ADDRESS.slice(2).toLowerCase(),
        ],
        data: "0x" + (19_000_000n).toString(16),
      },
    ],
  };
  const ev = evaluateTransferReceipt({ receipt, chainKey: "base", minUsd: PRICING.kitUsd });
  assert.equal(ev.ok, true);
  assert.equal(ev.amountUsd, 19);
}

// 4. HTTP + x402 402-first + MCP integration test
{
  const srv = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const port = srv.address().port;
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of ["/", "/icon.svg", "/robots.txt", "/sitemap.xml", "/llms.txt", "/openapi.json", "/.well-known/x402.json", "/.well-known/mcp.json", "/api/health", "/api/sample/audit", "/api/sample/index-ddl", "/api/sample/tco", "/api/sample/fixtures", "/api/sample-kit", "/badge.svg", "/report", "/guides/pganalyze-alternative-explain-analyze"]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `GET ${p} failed`);
      const h = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(h.status, 200, `HEAD ${p} failed`);
    }

    for (const p of ["/api/plan/audit", "/api/plan/index-ddl", "/api/plan/tco"]) {
      const r = await fetch(`${base}${p}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      assert.equal(r.status, 402, `POST ${p} should return 402`);
      assert.ok(r.headers.get("payment-required"), `Missing PAYMENT-REQUIRED on ${p}`);
    }
    const rFix = await fetch(`${base}/api/plan/fixtures`);
    assert.equal(rFix.status, 402);

    const mcpRes = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    assert.equal(mcpRes.status, 200);
    const mcpJson = await mcpRes.json();
    assert.equal(mcpJson.result.tools.length, 4);
    for (const t of mcpJson.result.tools) {
      assert.equal(t.annotations.readOnlyHint, true);
    }

    const callRes = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "generate_index_ddl", arguments: { sample: true } } }),
    });
    const callJson = await callRes.json();
    assert.ok(callJson.result.content[0].text.includes("CREATE INDEX CONCURRENTLY"));
  } finally {
    srv.close();
  }
}

// 5. CLI & stdio MCP round-trip test
{
  const cliPath = path.join(PROJECT_ROOT, "bin", "cli.mjs");
  const res = spawnSync("node", [cliPath, "--stdio"], {
    input: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n",
    encoding: "utf8",
  });
  assert.equal(res.status, 0);
  const parsed = JSON.parse(res.stdout.trim());
  assert.equal(parsed.result.tools.length, 4);
}

console.log("PlanMint x402: ALL TESTS PASSED");
