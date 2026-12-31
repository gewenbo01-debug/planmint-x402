import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PLANMINT_GUIDES,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  calculateDbTco,
  generatePlanFixtures,
  getSampleAudit,
  getSampleIndexDdl,
} from "./planEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "POST",
      url: `${baseUrl}/api/plan/audit`,
      pricing: "$0.002 USDC (Base)",
      description:
        "10-rule Postgres & Supabase EXPLAIN (ANALYZE, BUFFERS) JSON/text bottleneck parser ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.auditAtomic,
        "10-Rule Postgres EXPLAIN ANALYZE Bottleneck Audit ($0.002 Base USDC)",
        `${baseUrl}/api/plan/audit`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/plan/index-ddl`,
      pricing: "$0.003 USDC (Base)",
      description:
        "Generate CREATE INDEX CONCURRENTLY, INCLUDE, ANALYZE, SET LOCAL work_mem & keyset SQL ($0.003 Base USDC)",
      accepts: buildAccept(
        PRICING.ddlAtomic,
        "Postgres CREATE INDEX CONCURRENTLY & Tuning DDL Generator ($0.003 Base USDC)",
        `${baseUrl}/api/plan/index-ddl`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/plan/tco`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Compute annual pganalyze ($149/mo) & Datadog DBM ($70/host) vs PlanMint savings ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.tcoAtomic,
        "Postgres APM TCO & IOPS Savings Calculator ($0.002 Base USDC)",
        `${baseUrl}/api/plan/tco`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/plan/fixtures`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Calibrated JSON & text Postgres EXPLAIN ANALYZE benchmark fixtures ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.fixturesAtomic,
        "Calibrated Postgres EXPLAIN ANALYZE Benchmark Fixtures ($0.002 Base USDC)",
        `${baseUrl}/api/plan/fixtures`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Postgres EXPLAIN ANALYZE Bottleneck Parser & Index Advisor`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/audit`,
    resources: endpoints.map((e) => e.url),
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-DB Postgres & Supabase EXPLAIN ANALYZE bottleneck parser, CREATE INDEX CONCURRENTLY DDL advisor, and pganalyze TCO alternative via x402 ($0.002), MCP & CLI.",
    url: baseUrl,
    mcpEndpoint: `${baseUrl}/mcp`,
    transport: "streamable-http",
    protocolVersions: ["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"],
    repository: GITHUB_REPO_URL,
    payment: {
      protocol: "x402",
      network: "eip155:8453",
      payTo: PAY_TO_ADDRESS,
      portal: PAYMENT_PORTAL,
    },
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleAudit = getSampleAudit("supabase_tenant_seq_scan");
  const sampleDdl = getSampleIndexDdl("supabase_tenant_seq_scan");
  const sampleTco = calculateDbTco({ clusters: 2, monthlyMonitoringSpendUsd: 149, monthlyDbComputeUsd: 350 });
  const sampleFixtures = generatePlanFixtures();

  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Deterministic Postgres & Supabase EXPLAIN (ANALYZE, BUFFERS) parser, CREATE INDEX CONCURRENTLY DDL generator & TCO advisor.",
      contact: { name: "Psyverse", url: PAYMENT_PORTAL },
      "x-guidance": `1. Test FREE /api/health, /api/sample/audit, /api/sample/index-ddl, /api/sample/tco, or /mcp first. 2. Paid x402 routes require EIP-3009 Base USDC to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.002-$0.003). 3. Self-host the $19 PlanMint Kit via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Free health & capability check",
          security: [],
          responses: { "200": { description: "Healthy" } },
        },
      },
      "/api/sample/audit": {
        get: {
          operationId: "getSampleAudit",
          summary: "Free calibrated EXPLAIN ANALYZE audit sample",
          security: [],
          responses: { "200": { description: "Sample audit JSON", content: { "application/json": { example: sampleAudit } } } },
        },
      },
      "/api/sample/index-ddl": {
        get: {
          operationId: "getSampleIndexDdl",
          summary: "Free calibrated CREATE INDEX CONCURRENTLY DDL sample",
          security: [],
          responses: { "200": { description: "Sample DDL JSON", content: { "application/json": { example: sampleDdl } } } },
        },
      },
      "/api/sample/tco": {
        get: {
          operationId: "getSampleTco",
          summary: "Free pganalyze vs PlanMint TCO math",
          security: [],
          responses: { "200": { description: "Sample TCO JSON", content: { "application/json": { example: sampleTco } } } },
        },
      },
      "/api/plan/audit": {
        post: {
          operationId: "auditExplainPlan",
          summary: "10-rule EXPLAIN ANALYZE bottleneck audit ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: { amount: PRICING.auditAtomic, currency: "USDC", network: "eip155:8453" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    planText: { type: "string" },
                    sqlText: { type: "string" },
                    environment: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Audit result", content: { "application/json": { example: sampleAudit } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/plan/index-ddl": {
        post: {
          operationId: "generateIndexDdl",
          summary: "Generate CREATE INDEX CONCURRENTLY & work_mem DDL ($0.003 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: { amount: PRICING.ddlAtomic, currency: "USDC", network: "eip155:8453" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    planText: { type: "string" },
                    sqlText: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "DDL result", content: { "application/json": { example: sampleDdl } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/plan/tco": {
        post: {
          operationId: "calculateDbTco",
          summary: "Database monitoring TCO savings calculator ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: { amount: PRICING.tcoAtomic, currency: "USDC", network: "eip155:8453" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    clusters: { type: "number" },
                    monthlyMonitoringSpendUsd: { type: "number" },
                    monthlyDbComputeUsd: { type: "number" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "TCO breakdown", content: { "application/json": { example: sampleTco } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/plan/fixtures": {
        get: {
          operationId: "getPlanFixtures",
          summary: "Calibrated EXPLAIN JSON & text test fixtures ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: { amount: PRICING.fixturesAtomic, currency: "USDC", network: "eip155:8453" },
          },
          responses: {
            "200": { description: "Fixtures payload", content: { "application/json": { example: sampleFixtures } } },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  const guideLines = PLANMINT_GUIDES.map((g) => `- ${baseUrl}/guides/${g.slug} — ${g.title}`).join("\n");
  return `# ${SERVICE_NAME}
> Deterministic Postgres & Supabase EXPLAIN (ANALYZE, BUFFERS) parser, CREATE INDEX CONCURRENTLY DDL generator & pganalyze ($149/mo) TCO alternative.

- Live Studio: ${baseUrl}/
- Remote MCP (Streamable HTTP): ${baseUrl}/mcp
- x402 Discovery: ${baseUrl}/.well-known/x402.json
- OpenAPI 3.1: ${baseUrl}/openapi.json
- Free Sample Audit: ${baseUrl}/api/sample/audit
- Free Sample DDL: ${baseUrl}/api/sample/index-ddl
- Paid x402 Endpoints (Base USDC eip155:8453, payTo ${PAY_TO_ADDRESS}):
  - POST ${baseUrl}/api/plan/audit ($0.002)
  - POST ${baseUrl}/api/plan/index-ddl ($0.003)
  - POST ${baseUrl}/api/plan/tco ($0.002)
  - GET ${baseUrl}/api/plan/fixtures ($0.002)
- Self-Hosted MIT Kit ($19 one-time): ${baseUrl}/#kit
- All-121-Kit Sovereign AI Bundle ($59): ${HUB_URL}
- CLI / stdio MCP: npx -y github:gewenbo01-debug/planmint-x402 --stdio

## Guides
${guideLines}
`;
}
