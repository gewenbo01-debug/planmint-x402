# PlanMint x402 · Postgres `EXPLAIN ANALYZE` Bottleneck Parser & Index Advisor

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-planmint-x402-5b4a0592/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-planmint-x402-5b4a0592)

Zero-DB sub-5ms PostgreSQL & Supabase `EXPLAIN (ANALYZE, BUFFERS)` execution plan parser, `CREATE INDEX CONCURRENTLY` DDL synthesizer, disk-spill `work_mem` calculator, and `pganalyze` ($149/mo) / `Datadog DBM` ($70/host/mo) TCO alternative via x402 (`$0.002` Base USDC), Streamable HTTP MCP, and zero-network CLI.

## Links

- **Live Studio:** [planmint.psyverse.fun](https://planmint.psyverse.fun)
- **Remote MCP:** `https://planmint.psyverse.fun/mcp`
- **All-110-Kit Bundle ($59):** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/planmint-x402](https://github.com/gewenbo01-debug/planmint-x402)
- **Unified Payment:** [psyverse.fun/payment](https://psyverse.fun/payment)

## Quick Start (`npx` & Local `stdio` MCP)

```bash
# Audit an EXPLAIN (ANALYZE, BUFFERS) JSON or text plan locally
npx -y github:gewenbo01-debug/planmint-x402 --audit --sample
npx -y github:gewenbo01-debug/planmint-x402 --index-ddl --sample
npx -y github:gewenbo01-debug/planmint-x402 --scan-dir .

# Connect to Claude Desktop / Cursor via local stdio MCP
npx -y github:gewenbo01-debug/planmint-x402 --stdio
```

## Paid x402 Endpoints (Base USDC · `eip155:8453`)

| Endpoint | Price | Purpose |
| :--- | :--- | :--- |
| `POST /api/plan/audit` | `$0.002` | 10-rule `EXPLAIN ANALYZE` bottleneck & cardinality audit |
| `POST /api/plan/index-ddl` | `$0.003` | Synthesize `CREATE INDEX CONCURRENTLY`, `ANALYZE`, `work_mem` & keyset SQL |
| `POST /api/plan/tco` | `$0.002` | Compute annual `pganalyze` / `Datadog DBM` / RDS IOPS savings |
| `GET /api/plan/fixtures` | `$0.002` | Calibrated JSON & text execution plan test fixtures |
