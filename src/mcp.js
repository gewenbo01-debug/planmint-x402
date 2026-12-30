import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  auditExecutionPlan,
  calculateDbTco,
  generateIndexDdl,
  getSampleAudit,
  getSampleIndexDdl,
  validatePlanInput,
} from "./planEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "audit_explain_plan",
    description:
      "Deterministic 10-rule PostgreSQL & Supabase EXPLAIN (ANALYZE, BUFFERS) JSON or text plan parser detecting Seq Scans, 10x+ row misestimates, external disk sorts, Nested Loop amplification, Heap Fetches, and deep OFFSET.",
    annotations: {
      title: "10-Rule Postgres EXPLAIN ANALYZE Audit",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        planText: { type: "string", maxLength: 524288, description: "Postgres EXPLAIN (ANALYZE, BUFFERS) JSON or text output" },
        sqlText: { type: "string", maxLength: 131072, description: "Optional SQL query for column/OFFSET/JSONB inspection" },
        environment: { type: "string", description: "Target environment label (production, staging, ci)" },
        sample: { type: "boolean", description: "Return calibrated Supabase slow-query plan audit sample" },
      },
    },
  },
  {
    name: "generate_index_ddl",
    description:
      "Generate immediately executable CREATE INDEX CONCURRENTLY, INCLUDE, ANALYZE, CREATE STATISTICS, SET LOCAL work_mem, and keyset cursor rewrites from a Postgres EXPLAIN plan.",
    annotations: {
      title: "Deterministic CREATE INDEX CONCURRENTLY DDL Generator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        planText: { type: "string", maxLength: 524288, description: "Postgres EXPLAIN (ANALYZE, BUFFERS) JSON or text output" },
        sqlText: { type: "string", maxLength: 131072, description: "Optional SQL query text" },
        sample: { type: "boolean", description: "Return calibrated CREATE INDEX CONCURRENTLY DDL sample" },
      },
    },
  },
  {
    name: "calculate_db_tco",
    description:
      "Calculate annual SaaS & IOPS savings comparing pganalyze ($149/mo) or Datadog DBM ($70/host) vs $0/mo self-hosted PlanMint.",
    annotations: {
      title: "Postgres APM & IOPS TCO Calculator",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        clusters: { type: "number", minimum: 1, description: "Number of Postgres clusters/hosts" },
        monthlyMonitoringSpendUsd: { type: "number", minimum: 0, description: "Monthly DB APM SaaS fee per cluster" },
        monthlyDbComputeUsd: { type: "number", minimum: 0, description: "Monthly Postgres compute/IOPS spend per cluster" },
      },
    },
  },
  {
    name: "get_planmint_health",
    description: "Check PlanMint x402 service health, Base USDC treasury address & Postgres EXPLAIN ANALYZE readiness.",
    annotations: {
      title: "PlanMint Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

async function runWithOptionalX402({ headers, baseUrl, pathname, amountAtomic, description, runner }) {
  const paymentPayload = extractPaymentHeader(headers);
  if (paymentPayload) {
    const resourceUrl = `${baseUrl}${pathname}`;
    const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
    if (!settled.ok) {
      return {
        isError: true,
        content: [{ type: "text", text: JSON.stringify(buildPaymentRequiredBody({ amountAtomic, resourceUrl, description })) }],
      };
    }
  }
  const output = await runner();
  return {
    content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
  };
}

const SUPPORTED_PROTOCOL_VERSIONS = ["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INSTRUCTIONS =
  "Use get_planmint_health, audit_explain_plan, generate_index_ddl, and calculate_db_tco to diagnose Postgres Seq Scans, disk sorts, Nested Loop N+1 amplification, and synthesize CREATE INDEX CONCURRENTLY DDL. Sample queries run free; paid x402 headers settle via Base USDC.";

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC request");
  }

  const { id, method, params } = rpc;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    const requested = typeof params?.protocolVersion === "string" ? params.protocolVersion.trim() : "";
    const negotiated = SUPPORTED_PROTOCOL_VERSIONS.includes(requested) ? requested : SUPPORTED_PROTOCOL_VERSIONS[0];
    return jsonRpcResult(id, {
      protocolVersion: negotiated,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      instructions: SERVER_INSTRUCTIONS,
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};

    if (name === "get_planmint_health") {
      return jsonRpcResult(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ok: true,
                service: SERVICE_NAME,
                serviceId: SERVICE_ID,
                version: SERVICE_VERSION,
                canonicalUrl: CANONICAL_URL,
                tools: TOOL_LIST.length,
                x402PricingUsd: PRICING,
              },
              null,
              2
            ),
          },
        ],
      });
    }

    if (name === "audit_explain_plan") {
      if (args.planText || args.sqlText) {
        const check = validatePlanInput(args);
        if (!check.ok) return jsonRpcError(id, -32602, check.error);
      }
      const res = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/plan/audit",
        amountAtomic: PRICING.auditAtomic,
        description: "10-Rule Postgres EXPLAIN ANALYZE Bottleneck Audit ($0.002 Base USDC)",
        runner: async () =>
          args.sample || (!args.planText && !args.sqlText)
            ? getSampleAudit("supabase_tenant_seq_scan")
            : auditExecutionPlan(args),
      });
      return jsonRpcResult(id, res);
    }

    if (name === "generate_index_ddl") {
      if (args.planText || args.sqlText) {
        const check = validatePlanInput(args);
        if (!check.ok) return jsonRpcError(id, -32602, check.error);
      }
      const res = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/plan/index-ddl",
        amountAtomic: PRICING.ddlAtomic,
        description: "Postgres CREATE INDEX CONCURRENTLY & Tuning DDL Generator ($0.003 Base USDC)",
        runner: async () =>
          args.sample || (!args.planText && !args.sqlText)
            ? getSampleIndexDdl("supabase_tenant_seq_scan")
            : generateIndexDdl(args),
      });
      return jsonRpcResult(id, res);
    }

    if (name === "calculate_db_tco") {
      const res = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/plan/tco",
        amountAtomic: PRICING.tcoAtomic,
        description: "Postgres APM TCO & IOPS Savings Calculator ($0.002 Base USDC)",
        runner: async () => calculateDbTco(args),
      });
      return jsonRpcResult(id, res);
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${name}`);
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
