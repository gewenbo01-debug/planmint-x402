/**
 * PlanMint x402 — Deterministic Postgres EXPLAIN (ANALYZE, BUFFERS) Bottleneck Engine
 * Parses both FORMAT JSON and classic text EXPLAIN ANALYZE outputs + SQL predicates.
 */

export const SAMPLE_SUPABASE_JSON_PLAN = JSON.stringify(
  [
    {
      Plan: {
        "Node Type": "Limit",
        "Startup Cost": 1420.12,
        "Total Cost": 18420.55,
        "Plan Rows": 25,
        "Actual Startup Time": 412.4,
        "Actual Total Time": 418.9,
        "Actual Rows": 25,
        "Actual Loops": 1,
        "Shared Hit Blocks": 1240,
        "Shared Read Blocks": 14820,
        Plans: [
          {
            "Node Type": "Sort",
            "Parent Relationship": "Outer",
            "Sort Key": ["created_at DESC"],
            "Sort Method": "external merge",
            "Sort Space Used": 18432,
            "Sort Space Type": "Disk",
            "Plan Rows": 120,
            "Actual Rows": 5840,
            "Actual Loops": 1,
            "Actual Total Time": 416.2,
            Plans: [
              {
                "Node Type": "Seq Scan",
                "Parent Relationship": "Outer",
                "Relation Name": "invoices",
                Schema: "public",
                Alias: "invoices",
                Filter: "((tenant_id = 't_991'::text) AND (status = 'paid'::text))",
                "Rows Removed by Filter": 241800,
                "Plan Rows": 120,
                "Actual Rows": 5840,
                "Actual Loops": 1,
                "Actual Total Time": 389.5,
                "Shared Hit Blocks": 1240,
                "Shared Read Blocks": 14820,
              },
            ],
          },
        ],
      },
      "Planning Time": 1.24,
      "Execution Time": 419.4,
    },
  ],
  null,
  2
);

export const SAMPLE_SUPABASE_SQL = `SELECT *
FROM public.invoices
WHERE tenant_id = 't_991' AND status = 'paid'
ORDER BY created_at DESC
LIMIT 25 OFFSET 0;`;

export const SAMPLE_SORT_SPILL_TEXT = `Limit  (cost=9810.40..9811.03 rows=25 width=128) (actual time=362.18..362.24 rows=25 loops=1)
  Buffers: shared hit=310 read=9840, temp read=4210 written=4215
  ->  Sort  (cost=9810.40..9895.15 rows=33900 width=128) (actual time=361.90..362.12 rows=25025 loops=1)
        Sort Key: created_at DESC
        Sort Method: external merge  Disk: 24576kB
        ->  Seq Scan on orders  (cost=0.00..7240.00 rows=33900 width=128) (actual time=0.14..218.40 rows=84200 loops=1)
              Filter: ((customer_id = 4201) AND (state = 'shipped'))
              Rows Removed by Filter: 315800
Planning Time: 0.92 ms
Execution Time: 363.88 ms`;

export const SAMPLE_SORT_SPILL_SQL = `SELECT * FROM public.orders
WHERE customer_id = 4201 AND state = 'shipped'
ORDER BY created_at DESC
LIMIT 25 OFFSET 25000;`;

export const SAMPLE_NESTED_LOOP_JSON = JSON.stringify(
  [
    {
      Plan: {
        "Node Type": "Nested Loop",
        "Join Type": "Inner",
        "Plan Rows": 18,
        "Actual Rows": 1420,
        "Actual Loops": 1,
        "Actual Total Time": 684.5,
        "Shared Hit Blocks": 4100,
        "Shared Read Blocks": 9200,
        Plans: [
          {
            "Node Type": "Seq Scan",
            "Parent Relationship": "Outer",
            "Relation Name": "workspaces",
            Filter: "(metadata @> '{\"tier\":\"pro\"}'::jsonb)",
            "Rows Removed by Filter": 28400,
            "Plan Rows": 18,
            "Actual Rows": 1420,
            "Actual Loops": 1,
            "Actual Total Time": 95.4,
          },
          {
            "Node Type": "Index Only Scan",
            "Parent Relationship": "Inner",
            "Relation Name": "events",
            "Index Name": "events_workspace_idx",
            "Index Cond": "(workspace_id = workspaces.id)",
            "Heap Fetches": 18400,
            "Plan Rows": 1,
            "Actual Rows": 1,
            "Actual Loops": 1420,
            "Actual Total Time": 0.41,
          },
        ],
      },
      "Planning Time": 1.8,
      "Execution Time": 686.2,
    },
  ],
  null,
  2
);

export const SAMPLE_NESTED_LOOP_SQL = `SELECT w.id, e.id
FROM public.workspaces w
JOIN public.events e ON e.workspace_id = w.id
WHERE w.metadata @> '{"tier":"pro"}' AND e.name ILIKE '%checkout%';`;

export const SAMPLE_FAST_JSON = JSON.stringify(
  [
    {
      Plan: {
        "Node Type": "Limit",
        "Plan Rows": 25,
        "Actual Rows": 25,
        "Actual Loops": 1,
        "Actual Total Time": 0.94,
        "Shared Hit Blocks": 18,
        "Shared Read Blocks": 0,
        Plans: [
          {
            "Node Type": "Index Only Scan",
            "Parent Relationship": "Outer",
            "Relation Name": "invoices",
            "Index Name": "idx_invoices_tenant_status_created",
            "Heap Fetches": 0,
            "Plan Rows": 25,
            "Actual Rows": 25,
            "Actual Loops": 1,
            "Actual Total Time": 0.88,
            "Shared Hit Blocks": 18,
            "Shared Read Blocks": 0,
          },
        ],
      },
      "Planning Time": 0.21,
      "Execution Time": 1.15,
    },
  ],
  null,
  2
);

export const SAMPLE_FAST_SQL = `SELECT id, total_cents, created_at
FROM public.invoices
WHERE tenant_id = 't_991' AND status = 'paid' AND (created_at, id) < ('2026-12-30T00:00:00Z', 'inv_991')
ORDER BY created_at DESC, id DESC
LIMIT 25;`;

const SQL_STOP_COLS = new Set([
  "and",
  "or",
  "not",
  "null",
  "true",
  "false",
  "is",
  "in",
  "any",
  "all",
  "select",
  "from",
  "where",
  "order",
  "by",
  "asc",
  "desc",
  "limit",
  "offset",
  "text",
  "uuid",
  "int",
  "integer",
  "bigint",
  "jsonb",
  "timestamp",
]);

function safeIdent(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
}

function extractColumnsFromExpr(expr) {
  const cols = [];
  const seen = new Set();
  // Match col =, col >, col <, col @>, col ILIKE, or table.col
  const regex = /\b(?:[a-z_][a-z0-9_]*\.)?([a-z_][a-z0-9_]*)\s*(?:=|!=|<>|>=|<=|>|<|@>|ilike\b|like\b|in\s*\()/gi;
  let m;
  while ((m = regex.exec(String(expr || ""))) !== null) {
    const col = safeIdent(m[1]);
    if (!col || SQL_STOP_COLS.has(col) || seen.has(col)) continue;
    seen.add(col);
    cols.push(col);
  }
  return cols;
}

function extractSqlMetadata(sqlText = "") {
  const sql = String(sqlText || "");
  const tables = [];
  const fromRe = /\b(?:from|join)\s+(?:[a-z_][a-z0-9_]*\.)?([a-z_][a-z0-9_]*)/gi;
  let fm;
  while ((fm = fromRe.exec(sql)) !== null) {
    const t = safeIdent(fm[1]);
    if (t && !tables.includes(t)) tables.push(t);
  }

  const whereMatch = sql.match(/\bwhere\b([\s\S]*?)(?:\bgroup\s+by\b|\border\s+by\b|\blimit\b|\boffset\b|;|$)/i);
  const whereCols = whereMatch ? extractColumnsFromExpr(whereMatch[1]) : [];

  const orderMatch = sql.match(/\border\s+by\s+([^\n;]+?)(?:\blimit\b|\boffset\b|;|$)/i);
  const orderCols = [];
  if (orderMatch) {
    for (const part of orderMatch[1].split(",")) {
      const m = part.trim().match(/^(?:[a-z_][a-z0-9_]*\.)?([a-z_][a-z0-9_]*)(?:\s+(asc|desc))?/i);
      if (m) {
        const col = safeIdent(m[1]);
        const dir = (m[2] || "ASC").toUpperCase();
        if (col && !SQL_STOP_COLS.has(col)) orderCols.push({ col, dir });
      }
    }
  }

  const offsetMatch = sql.match(/\boffset\s+(\d+)/i);
  const offsetValue = offsetMatch ? Number(offsetMatch[1]) : 0;
  const hasSelectStar = /\bselect\s+\*/i.test(sql);
  const jsonbCols = [];
  const jsonbRe = /\b(?:[a-z_][a-z0-9_]*\.)?([a-z_][a-z0-9_]*)\s*@>/gi;
  let jm;
  while ((jm = jsonbRe.exec(sql)) !== null) {
    const c = safeIdent(jm[1]);
    if (c && !jsonbCols.includes(c)) jsonbCols.push(c);
  }
  const ilikeCols = [];
  const ilikeRe = /\b(?:[a-z_][a-z0-9_]*\.)?([a-z_][a-z0-9_]*)\s+i?like\s+['"]%/gi;
  let im;
  while ((im = ilikeRe.exec(sql)) !== null) {
    const c = safeIdent(im[1]);
    if (c && !ilikeCols.includes(c)) ilikeCols.push(c);
  }

  return { tables, whereCols, orderCols, offsetValue, hasSelectStar, jsonbCols, ilikeCols };
}

function walkJsonNodes(node, out = []) {
  if (!node || typeof node !== "object") return out;
  out.push({
    nodeType: String(node["Node Type"] || "Unknown"),
    relation: safeIdent(node["Relation Name"] || ""),
    schema: safeIdent(node.Schema || "public") || "public",
    indexName: node["Index Name"] || null,
    filter: node.Filter || "",
    indexCond: node["Index Cond"] || "",
    sortKey: Array.isArray(node["Sort Key"]) ? node["Sort Key"] : [],
    sortMethod: node["Sort Method"] || "",
    sortSpaceType: node["Sort Space Type"] || "",
    sortSpaceUsedKb: Number(node["Sort Space Used"] || 0),
    hashBatches: Number(node["Hash Batches"] || 0),
    peakMemoryKb: Number(node["Peak Memory Usage"] || 0),
    planRows: Number(node["Plan Rows"] || 0),
    actualRows: Number(node["Actual Rows"] || 0),
    actualLoops: Number(node["Actual Loops"] || 1),
    actualTotalTimeMs: Number(node["Actual Total Time"] || 0),
    rowsRemovedByFilter: Number(node["Rows Removed by Filter"] || 0),
    sharedHitBlocks: Number(node["Shared Hit Blocks"] || 0),
    sharedReadBlocks: Number(node["Shared Read Blocks"] || 0),
    heapFetches: Number(node["Heap Fetches"] || 0),
    lossyHeapBlocks: Number(node["Lossy Heap Blocks"] || 0),
  });
  if (Array.isArray(node.Plans)) {
    for (const child of node.Plans) walkJsonNodes(child, out);
  }
  return out;
}

function parseTextExplain(planText) {
  const lines = String(planText || "").split(/\r?\n/);
  const nodes = [];
  let current = null;
  let executionTimeMs = null;
  let planningTimeMs = null;
  let globalHit = 0;
  let globalRead = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const planTm = line.match(/^Planning Time:\s*([\d.]+)\s*ms/i);
    if (planTm) {
      planningTimeMs = Number(planTm[1]);
      continue;
    }
    const execTm = line.match(/^Execution Time:\s*([\d.]+)\s*ms/i);
    if (execTm) {
      executionTimeMs = Number(execTm[1]);
      continue;
    }

    const nodeHeader = line.match(
      /^(?:->\s*)?(Seq Scan|Index Only Scan|Index Scan|Bitmap Heap Scan|Bitmap Index Scan|Nested Loop|Hash Join|Merge Join|Sort|Limit|Aggregate|Hash)\b(?:\s+(?:using\s+\S+\s+)?on\s+(?:[a-z_][a-z0-9_]*\.)?([a-z_][a-z0-9_]*))?.*?\(cost=[\d.]+\.\.[\d.]+\s+rows=(\d+)\s+width=\d+\)(?:\s*\(actual time=[\d.]+\.\.([\d.]+)\s+rows=(\d+)\s+loops=(\d+)\))?/i
    );
    if (nodeHeader) {
      current = {
        nodeType: nodeHeader[1],
        relation: safeIdent(nodeHeader[2] || ""),
        schema: "public",
        indexName: null,
        filter: "",
        indexCond: "",
        sortKey: [],
        sortMethod: "",
        sortSpaceType: "",
        sortSpaceUsedKb: 0,
        hashBatches: 0,
        peakMemoryKb: 0,
        planRows: Number(nodeHeader[3] || 0),
        actualTotalTimeMs: Number(nodeHeader[4] || 0),
        actualRows: Number(nodeHeader[5] || 0),
        actualLoops: Number(nodeHeader[6] || 1),
        rowsRemovedByFilter: 0,
        sharedHitBlocks: 0,
        sharedReadBlocks: 0,
        heapFetches: 0,
        lossyHeapBlocks: 0,
      };
      nodes.push(current);
      continue;
    }

    if (current) {
      const filt = line.match(/^Filter:\s*(.+)$/i);
      if (filt) current.filter = filt[1];
      const rem = line.match(/^Rows Removed by Filter:\s*(\d+)/i);
      if (rem) current.rowsRemovedByFilter = Number(rem[1]);
      const sk = line.match(/^Sort Key:\s*(.+)$/i);
      if (sk) current.sortKey = sk[1].split(",").map((s) => s.trim());
      const sm = line.match(/^Sort Method:\s*(.+?)\s+(Disk|Memory):\s*(\d+)kB/i);
      if (sm) {
        current.sortMethod = sm[1].trim();
        current.sortSpaceType = sm[2];
        current.sortSpaceUsedKb = Number(sm[3]);
      }
      const hb = line.match(/Batches:\s*(\d+)/i);
      if (hb) current.hashBatches = Number(hb[1]);
      const hf = line.match(/^Heap Fetches:\s*(\d+)/i);
      if (hf) current.heapFetches = Number(hf[1]);
      const lb = line.match(/Lossy:\s*(\d+)/i);
      if (lb) current.lossyHeapBlocks = Number(lb[1]);
    }

    const buf = line.match(/^Buffers:\s*(.+)$/i);
    if (buf) {
      const hitM = buf[1].match(/shared\s+hit=(\d+)/i);
      const readM = buf[1].match(/read=(\d+)/i);
      const h = hitM ? Number(hitM[1]) : 0;
      const r = readM ? Number(readM[1]) : 0;
      if (current) {
        current.sharedHitBlocks = Math.max(current.sharedHitBlocks, h);
        current.sharedReadBlocks = Math.max(current.sharedReadBlocks, r);
      } else {
        globalHit += h;
        globalRead += r;
      }
    }
  }

  return { nodes, executionTimeMs, planningTimeMs, globalHit, globalRead, format: "text" };
}

export function parseExplainPlan(planInput) {
  const raw = typeof planInput === "string" ? planInput.trim() : JSON.stringify(planInput || "");
  if (!raw) {
    return { ok: false, error: "Empty execution plan input", nodes: [], format: "empty" };
  }
  if (raw.startsWith("[") || raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      const rootObj = Array.isArray(parsed) ? parsed[0] : parsed;
      const planRoot = rootObj?.Plan || rootObj;
      if (planRoot && planRoot["Node Type"]) {
        const nodes = walkJsonNodes(planRoot);
        return {
          ok: true,
          format: "json",
          nodes,
          executionTimeMs: Number(rootObj["Execution Time"] || planRoot["Actual Total Time"] || 0),
          planningTimeMs: Number(rootObj["Planning Time"] || 0),
          globalHit: Number(planRoot["Shared Hit Blocks"] || 0),
          globalRead: Number(planRoot["Shared Read Blocks"] || 0),
        };
      }
    } catch {
      // Fall through to text parser
    }
  }
  const textParsed = parseTextExplain(raw);
  if (!textParsed.nodes.length) {
    return {
      ok: false,
      error: "Could not detect Postgres EXPLAIN ANALYZE JSON or text plan nodes.",
      nodes: [],
      format: "unknown",
    };
  }
  return { ok: true, ...textParsed };
}

export function validatePlanInput(body = {}) {
  const planText = body.planText ?? body.explainJson ?? body.plan;
  const sqlText = body.sqlText ?? body.sql;
  if (planText !== undefined && typeof planText !== "string" && typeof planText !== "object") {
    return { ok: false, error: "planText must be a string or JSON object/array" };
  }
  const rawPlan = typeof planText === "string" ? planText : planText ? JSON.stringify(planText) : "";
  if (rawPlan.length > 524288) return { ok: false, error: "planText exceeds 512KB limit" };
  if (sqlText !== undefined && typeof sqlText !== "string") return { ok: false, error: "sqlText must be a string" };
  if ((sqlText || "").length > 131072) return { ok: false, error: "sqlText exceeds 128KB limit" };
  if (!rawPlan.trim() && !(sqlText || "").trim() && !body.scenario) {
    return { ok: false, error: "Provide planText (EXPLAIN ANALYZE JSON/text), sqlText, or scenario" };
  }
  if (rawPlan.trim()) {
    const parsed = parseExplainPlan(rawPlan);
    if (!parsed.ok) return { ok: false, error: parsed.error };
  }
  return { ok: true };
}

function buildCompositeIndexDdl({ table, filterCols, orderCols, includeCols = [] }) {
  const tbl = safeIdent(table) || "target_table";
  const eqCols = filterCols.filter((c) => !orderCols.some((o) => o.col === c));
  const ordered = [
    ...eqCols.map((c) => c),
    ...orderCols.map((o) => (o.dir === "DESC" ? `${o.col} DESC` : o.col)),
  ];
  if (!ordered.length) ordered.push("created_at DESC");
  const idxNameParts = [...eqCols, ...orderCols.map((o) => o.col)].slice(0, 4);
  const idxName = `idx_${tbl}_${idxNameParts.join("_") || "perf"}`.slice(0, 60);
  const incClause = includeCols.length ? ` INCLUDE (${includeCols.join(", ")})` : "";
  return `CREATE INDEX CONCURRENTLY IF NOT EXISTS ${idxName} ON public.${tbl} (${ordered.join(", ")})${incClause};`;
}

export function auditExecutionPlan({ planText, sqlText = "", environment = "production" } = {}) {
  const parsed = planText ? parseExplainPlan(planText) : { ok: true, format: "sql-only", nodes: [], executionTimeMs: 0, planningTimeMs: 0, globalHit: 0, globalRead: 0 };
  const sqlMeta = extractSqlMetadata(sqlText);
  const nodes = parsed.nodes || [];
  const findings = [];
  const ddlStatements = [];
  const ddlSeen = new Set();

  const pushDdl = (stmt) => {
    if (stmt && !ddlSeen.has(stmt)) {
      ddlSeen.add(stmt);
      ddlStatements.push(stmt);
    }
  };

  let totalHit = parsed.globalHit || 0;
  let totalRead = parsed.globalRead || 0;
  let maxRowDrift = 1;

  for (const n of nodes) {
    totalHit = Math.max(totalHit, n.sharedHitBlocks);
    totalRead = Math.max(totalRead, n.sharedReadBlocks);
    const tbl = n.relation || sqlMeta.tables[0] || "target_table";
    const filterCols = [...new Set([...extractColumnsFromExpr(n.filter), ...sqlMeta.whereCols])];
    const orderCols = sqlMeta.orderCols.length
      ? sqlMeta.orderCols
      : nodes
          .flatMap((x) => x.sortKey || [])
          .map((sk) => {
            const m = sk.trim().match(/^(?:[a-z_][a-z0-9_]*\.)?([a-z_][a-z0-9_]*)(?:\s+(DESC|ASC))?/i);
            return m ? { col: safeIdent(m[1]), dir: (m[2] || "ASC").toUpperCase() } : null;
          })
          .filter(Boolean);

    // PLN-01: Sequential Scan on large table or high filter waste
    if (/^Seq Scan/i.test(n.nodeType) && (n.actualRows >= 1000 || n.rowsRemovedByFilter >= 500)) {
      const wasted = n.rowsRemovedByFilter || n.actualRows;
      const ddl = buildCompositeIndexDdl({ table: tbl, filterCols, orderCols });
      pushDdl(ddl);
      findings.push({
        ruleId: "PLN-01",
        severity: wasted >= 10000 ? "CRITICAL" : "HIGH",
        node: `Seq Scan on ${tbl}`,
        impact: `Scanned ${wasted.toLocaleString("en-US")} wasted rows in ${n.actualTotalTimeMs.toFixed(1)}ms.`,
        fix: ddl,
      });
    }

    // PLN-02: Severe Cardinality Misestimation
    if (n.planRows > 0 && n.actualRows > 0 && Math.max(n.actualRows, n.planRows) >= 100) {
      const ratio = Math.max(n.actualRows / n.planRows, n.planRows / n.actualRows);
      if (ratio >= 10) {
        maxRowDrift = Math.max(maxRowDrift, Math.round(ratio));
        const analyzeStmt = `ANALYZE public.${tbl};`;
        pushDdl(analyzeStmt);
        if (filterCols.length >= 2) {
          pushDdl(
            `CREATE STATISTICS IF NOT EXISTS stat_${tbl}_${filterCols.slice(0, 2).join("_")} (dependencies, ndistinct) ON ${filterCols.slice(0, 2).join(", ")} FROM public.${tbl};`
          );
        }
        findings.push({
          ruleId: "PLN-02",
          severity: ratio >= 25 ? "HIGH" : "MEDIUM",
          node: `${n.nodeType}${n.relation ? ` on ${n.relation}` : ""}`,
          impact: `Planner estimated ${n.planRows} rows vs ${n.actualRows} actual (${Math.round(ratio)}x drift).`,
          fix: analyzeStmt,
        });
      }
    }

    // PLN-03: External Merge Disk Sort Spill
    if (/Disk/i.test(n.sortSpaceType) || /external merge/i.test(n.sortMethod)) {
      const recMb = Math.min(256, Math.max(16, Math.pow(2, Math.ceil(Math.log2(Math.max(16, Math.ceil((n.sortSpaceUsedKb * 2) / 1024)))))));
      const workMemSql = `SET LOCAL work_mem = '${recMb}MB';`;
      pushDdl(workMemSql);
      findings.push({
        ruleId: "PLN-03",
        severity: "HIGH",
        node: "Sort (external merge Disk)",
        impact: `Sort spilled ${(n.sortSpaceUsedKb / 1024).toFixed(1)} MB to temporary disk files.`,
        fix: `${workMemSql} (or add composite index covering ORDER BY)`,
      });
    }

    // PLN-04: Hash Join Batch Disk Spill
    if (n.hashBatches > 1) {
      const hashSql = "SET LOCAL work_mem = '64MB';";
      pushDdl(hashSql);
      findings.push({
        ruleId: "PLN-04",
        severity: "HIGH",
        node: n.nodeType,
        impact: `Hash table spilled across ${n.hashBatches} disk batches.`,
        fix: hashSql,
      });
    }

    // PLN-05: Nested Loop N+1 Amplification
    const totalLoopedWork = nodes.filter((c) => c.actualLoops >= 50);
    if (/Nested Loop/i.test(n.nodeType) && totalLoopedWork.length > 0) {
      const maxLoops = Math.max(...totalLoopedWork.map((c) => c.actualLoops));
      findings.push({
        ruleId: "PLN-05",
        severity: maxLoops >= 500 ? "CRITICAL" : "HIGH",
        node: `Nested Loop (${maxLoops} inner loops)`,
        impact: `Inner node executed ${maxLoops.toLocaleString("en-US")} times (${n.actualTotalTimeMs.toFixed(1)}ms total).`,
        fix: "Refresh stats with ANALYZE or rewrite subquery/join using CTE + ANY($1) batching to unlock Hash Join.",
      });
    }

    // PLN-06: High Shared Read Ratio or Visibility Map Heap Fetches
    if (n.heapFetches >= 1000) {
      const vacSql = `VACUUM (ANALYZE) public.${tbl};`;
      pushDdl(vacSql);
      findings.push({
        ruleId: "PLN-06",
        severity: "MEDIUM",
        node: `${n.nodeType} (${n.indexName || tbl})`,
        impact: `${n.heapFetches.toLocaleString("en-US")} Heap Fetches degraded Index-Only Scan performance.`,
        fix: vacSql,
      });
    }

    // PLN-10: Lossy Bitmap Heap Scan
    if (n.lossyHeapBlocks > 0) {
      const bmpSql = "SET LOCAL work_mem = '64MB';";
      pushDdl(bmpSql);
      findings.push({
        ruleId: "PLN-10",
        severity: "MEDIUM",
        node: `Bitmap Heap Scan on ${tbl}`,
        impact: `${n.lossyHeapBlocks} lossy heap blocks forced full-page re-checks.`,
        fix: bmpSql,
      });
    }

    // PLN-08 from filter JSONB/ILIKE inside plan
    if (/@>/.test(n.filter) || sqlMeta.jsonbCols.length > 0) {
      const jcol = sqlMeta.jsonbCols[0] || extractColumnsFromExpr(n.filter)[0] || "metadata";
      const ginDdl = `CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_${tbl}_${jcol}_gin ON public.${tbl} USING GIN (${jcol} jsonb_path_ops);`;
      pushDdl(ginDdl);
      if (!findings.some((f) => f.ruleId === "PLN-08")) {
        findings.push({
          ruleId: "PLN-08",
          severity: "HIGH",
          node: `JSONB @> Filter on ${tbl}.${jcol}`,
          impact: "Unindexed JSONB containment operator evaluates full payload per row.",
          fix: ginDdl,
        });
      }
    }
  }

  // SQL-derived checks (PLN-07 Deep OFFSET, PLN-08 ILIKE trigram, PLN-09 SELECT *)
  const primaryTable = nodes.find((n) => n.relation)?.relation || sqlMeta.tables[0] || "target_table";
  if (sqlMeta.offsetValue >= 500) {
    const keysetRewrite = `-- Replace OFFSET ${sqlMeta.offsetValue} with Keyset Cursor:\nWHERE (created_at, id) < ($1, $2)\nORDER BY created_at DESC, id DESC\nLIMIT 25;`;
    pushDdl(keysetRewrite);
    findings.push({
      ruleId: "PLN-07",
      severity: "HIGH",
      node: `OFFSET ${sqlMeta.offsetValue} Deep Pagination`,
      impact: `Database must scan and discard ${sqlMeta.offsetValue.toLocaleString("en-US")} rows before returning page.`,
      fix: "Switch to cursor/keyset pagination WHERE (created_at, id) < ($1, $2).",
    });
  }

  if (sqlMeta.ilikeCols.length > 0 && !findings.some((f) => f.ruleId === "PLN-08")) {
    const tcol = sqlMeta.ilikeCols[0];
    const trgmDdl = `CREATE EXTENSION IF NOT EXISTS pg_trgm;\nCREATE INDEX CONCURRENTLY IF NOT EXISTS idx_${primaryTable}_${tcol}_trgm ON public.${primaryTable} USING GIN (${tcol} gin_trgm_ops);`;
    pushDdl(trgmDdl);
    findings.push({
      ruleId: "PLN-08",
      severity: "HIGH",
      node: `Leading-Wildcard ILIKE on ${primaryTable}.${tcol}`,
      impact: "ILIKE '%...%' cannot use standard B-tree indexes.",
      fix: trgmDdl,
    });
  }

  if (sqlMeta.hasSelectStar && (totalRead > 100 || nodes.some((n) => /^Seq Scan/i.test(n.nodeType)))) {
    findings.push({
      ruleId: "PLN-09",
      severity: "LOW",
      node: "SELECT * Wide Projection",
      impact: "SELECT * prevents Postgres Index-Only Scans and increases heap/TOAST I/O.",
      fix: "Select only required columns and include them in CREATE INDEX ... INCLUDE (...).",
    });
  }

  const totalBlocks = totalHit + totalRead;
  const cacheHitPct = totalBlocks > 0 ? Number(((totalHit / totalBlocks) * 100).toFixed(2)) : 100;
  if (totalRead >= 1000 && cacheHitPct < 90) {
    findings.push({
      ruleId: "PLN-06",
      severity: "MEDIUM",
      node: "Buffer Cache Miss Ratio",
      impact: `Only ${cacheHitPct}% shared buffer hit (${((totalRead * 8) / 1024).toFixed(1)} MB read from disk).`,
      fix: "Add covering INCLUDE index to shrink working set into shared_buffers.",
    });
  }

  const weight = { CRITICAL: 32, HIGH: 20, MEDIUM: 10, LOW: 5 };
  const penalty = findings.reduce((acc, f) => acc + (weight[f.severity] || 10), 0);
  const healthScore = Math.max(5, 100 - penalty);
  const verdict = findings.some((f) => f.severity === "CRITICAL")
    ? "BLOCK"
    : findings.some((f) => f.severity === "HIGH" || f.severity === "MEDIUM")
    ? "WARN"
    : "PASS";

  const execMs = Number((parsed.executionTimeMs || 0).toFixed(2));
  const projectedMs = findings.length ? Number(Math.max(0.8, execMs * 0.015).toFixed(2)) : execMs;

  return {
    ok: true,
    service: "PlanMint x402",
    environment,
    format: parsed.format,
    verdict,
    healthScore,
    findingsCount: findings.length,
    metrics: {
      executionTimeMs: execMs,
      projectedOptimizedMs: projectedMs,
      estimatedSpeedupX: execMs > 0 && projectedMs > 0 ? Number((execMs / projectedMs).toFixed(1)) : 1,
      sharedHitBlocks: totalHit,
      sharedReadBlocks: totalRead,
      diskReadMb: Number(((totalRead * 8) / 1024).toFixed(2)),
      cacheHitPct,
      maxRowMisestimateX: maxRowDrift,
    },
    findings,
    recommendedSql: ddlStatements,
  };
}

export function generateIndexDdl({ planText, sqlText = "" } = {}) {
  const audit = auditExecutionPlan({ planText, sqlText });
  const migrationBlock = [
    "-- Generated by PlanMint x402 (https://planmint.psyverse.fun)",
    "-- NOTE: Run CREATE INDEX CONCURRENTLY statements outside a BEGIN/COMMIT transaction block.",
    ...(audit.recommendedSql.length ? audit.recommendedSql : ["-- No missing indexes or disk spills detected; plan is healthy."]),
  ].join("\n\n");

  return {
    ok: true,
    verdict: audit.verdict,
    preHealthScore: audit.healthScore,
    findingsResolved: audit.findingsCount,
    projectedOptimizedMs: audit.metrics.projectedOptimizedMs,
    estimatedSpeedupX: audit.metrics.estimatedSpeedupX,
    ddlStatements: audit.recommendedSql,
    migrationSql: migrationBlock,
  };
}

export function calculateDbTco({
  clusters = 2,
  monthlyMonitoringSpendUsd = 149,
  monthlyDbComputeUsd = 350,
} = {}) {
  const c = Math.max(1, Number(clusters || 1));
  const currentSaas = Math.max(0, Number(monthlyMonitoringSpendUsd || 0)) * c;
  const currentDb = Math.max(0, Number(monthlyDbComputeUsd || 0)) * c;
  const estimatedIopsSavingsMonthly = Math.round(currentDb * 0.25);
  const annualSaasSaved = currentSaas * 12;
  const annualInfraSaved = estimatedIopsSavingsMonthly * 12;
  const totalFirstYearNetSavingsUsd = annualSaasSaved + annualInfraSaved - 19;

  return {
    ok: true,
    clusters: c,
    currentMonthlyMonitoringSpendUsd: currentSaas,
    pganalyzeAnnualEquivalentUsd: 149 * 12 * c,
    datadogDbmAnnualEquivalentUsd: 70 * 12 * c,
    estimatedMonthlyComputeIopsSavedUsd: estimatedIopsSavingsMonthly,
    planmintKitOneTimeUsd: 19,
    annualSaasTaxSavedUsd: annualSaasSaved,
    totalFirstYearNetSavingsUsd,
    recommendation:
      totalFirstYearNetSavingsUsd > 500
        ? "Eliminate recurring APM seat/host fees for dev/staging and ship $19 self-hosted PlanMint CI gates."
        : "Use free browser previews or $0.002/call x402 API for ad-hoc query triage.",
  };
}

export function getSampleAudit(scenario = "supabase_tenant_seq_scan") {
  if (scenario === "ecommerce_sort_disk_spill") {
    return auditExecutionPlan({ planText: SAMPLE_SORT_SPILL_TEXT, sqlText: SAMPLE_SORT_SPILL_SQL });
  }
  if (scenario === "n_plus_one_nested_loop") {
    return auditExecutionPlan({ planText: SAMPLE_NESTED_LOOP_JSON, sqlText: SAMPLE_NESTED_LOOP_SQL });
  }
  if (scenario === "indexed_covering_fast_plan") {
    return auditExecutionPlan({ planText: SAMPLE_FAST_JSON, sqlText: SAMPLE_FAST_SQL });
  }
  if (scenario === "db_tco_roi") {
    return calculateDbTco({ clusters: 2, monthlyMonitoringSpendUsd: 149, monthlyDbComputeUsd: 350 });
  }
  return auditExecutionPlan({ planText: SAMPLE_SUPABASE_JSON_PLAN, sqlText: SAMPLE_SUPABASE_SQL });
}

export function getSampleIndexDdl(scenario = "supabase_tenant_seq_scan") {
  if (scenario === "ecommerce_sort_disk_spill") {
    return generateIndexDdl({ planText: SAMPLE_SORT_SPILL_TEXT, sqlText: SAMPLE_SORT_SPILL_SQL });
  }
  if (scenario === "n_plus_one_nested_loop") {
    return generateIndexDdl({ planText: SAMPLE_NESTED_LOOP_JSON, sqlText: SAMPLE_NESTED_LOOP_SQL });
  }
  return generateIndexDdl({ planText: SAMPLE_SUPABASE_JSON_PLAN, sqlText: SAMPLE_SUPABASE_SQL });
}

export function generatePlanFixtures() {
  return {
    ok: true,
    fixtures: [
      { id: "supabase_tenant_seq_scan", format: "json", planText: SAMPLE_SUPABASE_JSON_PLAN, sqlText: SAMPLE_SUPABASE_SQL },
      { id: "ecommerce_sort_disk_spill", format: "text", planText: SAMPLE_SORT_SPILL_TEXT, sqlText: SAMPLE_SORT_SPILL_SQL },
      { id: "n_plus_one_nested_loop", format: "json", planText: SAMPLE_NESTED_LOOP_JSON, sqlText: SAMPLE_NESTED_LOOP_SQL },
      { id: "indexed_covering_fast_plan", format: "json", planText: SAMPLE_FAST_JSON, sqlText: SAMPLE_FAST_SQL },
    ],
  };
}
