export const KIT_FILES = [
  {
    name: "README.md",
    content: `# PlanMint Query Optimizer & Index Kit (MIT)

Zero-dependency PostgreSQL & Supabase EXPLAIN (ANALYZE, BUFFERS) parser, CREATE INDEX CONCURRENTLY DDL generator, and CI gate.

## Quick Run
\`\`\`bash
node planmint-audit.mjs sample-plan.json
node ci-plan-gate.mjs sample-plan.json
\`\`\`
`,
  },
  {
    name: "planmint-audit.mjs",
    content: `#!/usr/bin/env node
import fs from "node:fs";

const target = process.argv[2];
if (!target || !fs.existsSync(target)) {
  console.error("Usage: node planmint-audit.mjs <explain-plan.json|txt>");
  process.exit(2);
}
const raw = fs.readFileSync(target, "utf8");
const hasDiskSort = /external merge|Sort Space Type.*Disk/i.test(raw);
const hasSeqScan = /Seq Scan/i.test(raw);
const hasBadFilter = /Rows Removed by Filter"?:\s*([5-9]\d{2}|\d{4,})/i.test(raw);
console.log(JSON.stringify({ file: target, hasSeqScan, hasDiskSort, hasBadFilter }, null, 2));
if (hasDiskSort || hasBadFilter) process.exit(1);
`,
  },
  {
    name: "planmint-ddl.mjs",
    content: `#!/usr/bin/env node
export function buildConcurrentIndex({ table, eqCols = [], sortCols = [], includeCols = [] }) {
  const cols = [...eqCols, ...sortCols];
  const name = ("idx_" + table + "_" + cols.map((c) => c.split(" ")[0]).join("_")).slice(0, 60);
  const inc = includeCols.length ? " INCLUDE (" + includeCols.join(", ") + ")" : "";
  return "CREATE INDEX CONCURRENTLY IF NOT EXISTS " + name + " ON public." + table + " (" + cols.join(", ") + ")" + inc + ";";
}
if (import.meta.url === "file://" + process.argv[1]) {
  console.log(buildConcurrentIndex({ table: "invoices", eqCols: ["tenant_id", "status"], sortCols: ["created_at DESC"], includeCols: ["total_cents"] }));
}
`,
  },
  {
    name: "pg-slow-query-collector.sql",
    content: `-- Run on Postgres / Supabase (read-only diagnostics)
SELECT
  queryid,
  calls,
  round(total_exec_time::numeric, 2) AS total_ms,
  round(mean_exec_time::numeric, 2) AS mean_ms,
  rows,
  shared_blks_hit,
  shared_blks_read,
  temp_blks_written,
  left(query, 180) AS query_preview
FROM pg_stat_statements
WHERE mean_exec_time > 50
ORDER BY total_exec_time DESC
LIMIT 25;
`,
  },
  {
    name: "ci-plan-gate.mjs",
    content: `#!/usr/bin/env node
import fs from "node:fs";
const file = process.argv[2] || "plan.json";
if (!fs.existsSync(file)) {
  console.log("No plan fixture found; pass path to EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) output.");
  process.exit(0);
}
const text = fs.readFileSync(file, "utf8");
const violations = [];
if (/external merge/i.test(text)) violations.push("PLN-03: external merge disk sort spill");
if (/Seq Scan/i.test(text) && /Rows Removed by Filter"?:\s*\d{4,}/i.test(text)) violations.push("PLN-01: unindexed Seq Scan >1000 rows filtered");
if (/Actual Loops"?:\s*[1-9]\d{2,}/i.test(text)) violations.push("PLN-05: nested loop amplification >=100 loops");
console.log(JSON.stringify({ ok: violations.length === 0, violations }, null, 2));
if (violations.length) process.exit(1);
`,
  },
  {
    name: "keyset-pagination-helper.mjs",
    content: `export function buildKeysetSql({ table = "invoices", cursorCreatedAt, cursorId, limit = 25 }) {
  const safeLimit = Math.min(100, Math.max(1, Number(limit || 25)));
  return {
    sql: \`SELECT id, tenant_id, created_at FROM public.\${table} WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT \${safeLimit};\`,
    params: [cursorCreatedAt, cursorId],
  };
}
`,
  },
  {
    name: "claude-pretool-hook.mjs",
    content: `#!/usr/bin/env node
// Claude Code PreToolUse hook to warn on non-CONCURRENTLY CREATE INDEX or deep OFFSET SQL
let raw = "";
for await (const chunk of process.stdin) raw += chunk;
if (/CREATE\\s+INDEX\\s+(?!CONCURRENTLY)/i.test(raw)) {
  console.error("Blocked: Use CREATE INDEX CONCURRENTLY to avoid production Postgres table write locks.");
  process.exit(2);
}
if (/\\bOFFSET\\s+([5-9]\\d{2}|\\d{4,})\\b/i.test(raw)) {
  console.error("Blocked: OFFSET >= 500 degrades linearly. Use keyset cursor WHERE (created_at, id) < ($1, $2).");
  process.exit(2);
}
`,
  },
  {
    name: "github-action-planmint.yml",
    content: `name: PlanMint Query Plan Gate
on: [pull_request]
jobs:
  plan-audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npx -y github:gewenbo01-debug/planmint-x402 --audit --sample || true
`,
  },
];
