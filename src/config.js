export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/planmint-x402";
export const SERVICE_NAME = "PlanMint x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://planmint.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/planmint-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/planmint-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/planmint-x402/badges/score.svg";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payapi.network";

export const PLANMINT_SIGNING_SECRET =
  process.env.PLANMINT_SIGNING_SECRET || "planmint-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  auditUsd: 0.002,
  auditAtomic: "2000",
  ddlUsd: 0.003,
  ddlAtomic: "3000",
  tcoUsd: 0.002,
  tcoAtomic: "2000",
  fixturesUsd: 0.002,
  fixturesAtomic: "2000",
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://base-rpc.publicnode.com",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arbitrum-one-rpc.publicnode.com",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const SAMPLE_SCENARIOS = [
  { mode: "audit", scenario: "supabase_tenant_seq_scan", label: "Supabase Multi-Tenant Seq Scan + 48x Row Misestimate (BLOCK)" },
  { mode: "index-ddl", scenario: "supabase_tenant_seq_scan", label: "Synthesize CREATE INDEX CONCURRENTLY + ANALYZE + INCLUDE DDL" },
  { mode: "audit", scenario: "ecommerce_sort_disk_spill", label: "External Merge Disk Sort Spill + Deep OFFSET 25000 (WARN)" },
  { mode: "audit", scenario: "n_plus_one_nested_loop", label: "Nested Loop N+1 Amplification (1,420 Loops) + JSONB Scan (BLOCK)" },
  { mode: "audit", scenario: "indexed_covering_fast_plan", label: "Covering Index-Only Scan <1.2ms + Zero Disk Spill (PASS)" },
  { mode: "tco", scenario: "db_tco_roi", label: "pganalyze ($149/mo) & Datadog DBM ($70/host) TCO Savings Math" },
];

export const PLANMINT_GUIDES = [
  {
    slug: "pganalyze-alternative-explain-analyze",
    title: "pganalyze ($149/mo) vs PlanMint: Zero-DB Postgres EXPLAIN ANALYZE Advisor",
    description:
      "Compare enterprise Postgres APM monitoring ($149-$499/mo) with <5ms offline EXPLAIN (ANALYZE, BUFFERS) parsing and CREATE INDEX CONCURRENTLY DDL generation.",
    summary:
      "SaaS database monitoring platforms charge $149 to $499/month per server while requiring live production telemetry agents. PlanMint parses raw EXPLAIN (ANALYZE, BUFFERS) JSON or text plans offline in <5ms and outputs non-blocking CREATE INDEX CONCURRENTLY DDL immediately.",
    competitor: "pganalyze ($149-$499/mo) / Datadog DBM ($70/host/mo)",
    competitorRule:
      "Choose pganalyze or Datadog DBM if you need 24/7 pg_stat_statements fleet telemetry, automated bloat alerts across dozens of RDS clusters, and multi-team incident dashboards; choose PlanMint whenever you want instant offline EXPLAIN ANALYZE bottleneck triage, exact CREATE INDEX CONCURRENTLY DDL, and CI query gates at $0/mo recurring SaaS tax.",
    pitfalls: [
      "Deploying CREATE INDEX without CONCURRENTLY on hot Postgres tables, locking production writes for minutes during peak traffic.",
      "Ignoring Rows Removed by Filter alongside 50x Plan vs Actual row divergence caused by stale ANALYZE histograms.",
      "Paying $149+/mo for continuous APM SaaS just to diagnose 4 slow Supabase or Neon endpoints during launch.",
    ],
    rows: [
      ["Monthly Recurring Fee", "$0/mo self-hosted ($19 MIT kit or $0.002/call)", "$149-$499/mo (pganalyze) or $70/host (Datadog DBM)"],
      ["Production Credentials Needed", "Zero — paste EXPLAIN JSON/text offline or via CLI", "Requires live DB collector user & agent"],
      ["Actionable DDL Output", "Emits CREATE INDEX CONCURRENTLY, INCLUDE, ANALYZE & keyset SQL", "Wait-event graphs with manual index drafting"],
      ["CI / AI Agent Integration", "Native MCP (/mcp) + x402 + JSON exit codes", "Web UI dashboard + seat-gated API"],
    ],
    faqs: [
      {
        q: "Does PlanMint need access to my live Postgres or Supabase database?",
        a: "No. PlanMint works 100% offline on the EXPLAIN (ANALYZE, BUFFERS) JSON or text output plus optional SQL text—zero credentials or network DB connections leave your environment.",
      },
      {
        q: "Why does PlanMint always emit CREATE INDEX CONCURRENTLY?",
        a: "A standard CREATE INDEX acquires a SHARE lock that blocks INSERT, UPDATE, and DELETE writes. Adding CONCURRENTLY builds the index online without downtime.",
      },
      {
        q: "Can PlanMint parse both FORMAT JSON and plain-text EXPLAIN ANALYZE?",
        a: "Yes. Both EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) arrays and standard Postgres text execution plans are parsed deterministically.",
      },
      {
        q: "When should I stick with pganalyze instead of PlanMint?",
        a: "Stick with pganalyze if your organization needs continuous 24/7 pg_stat_statements fleet time-series tracking and automated multi-cluster alert routing.",
      },
      {
        q: "How much does the self-hosted PlanMint kit cost?",
        a: "A one-time $19 USDC/USDT or PayPal payment unlocks all 8 MIT source files permanently, or you can unlock All 110 Kits for $59.",
      },
    ],
  },
  {
    slug: "fix-postgres-seq-scan-create-index-concurrently",
    title: "Fix Postgres Sequential Scans on 1M+ Row Tables Without Write Locks",
    description:
      "Diagnose high Rows Removed by Filter in Seq Scan nodes and generate composite B-tree + INCLUDE covering indexes safely.",
    summary:
      "When Postgres scans 480,000 rows to return 20 rows, CPU and IOPS budgets collapse. PlanMint extracts equality, range, and ORDER BY predicates from Filter conditions and SQL to emit minimal-bloat composite indexes.",
    competitor: "Manual DBA Consulting / AWS RDS Performance Insights",
    competitorRule:
      "Choose AWS RDS Performance Insights if you want instance-level vCPU wait-event timelines on Aurora; choose PlanMint whenever you need exact column-ordered CREATE INDEX CONCURRENTLY DDL from an EXPLAIN node in <5ms.",
    pitfalls: [
      "Putting low-selectivity boolean or timestamp range columns before equality tenant_id columns in a composite B-tree index.",
      "Using SELECT * on hot list endpoints, preventing Postgres Index-Only Scans and forcing thousands of random heap fetches.",
      "Wrapping indexed timestamp columns in DATE(created_at) or LOWER(email), silently forcing a full Seq Scan.",
    ],
    rows: [
      ["Seq Scan Waste Signal", "Rows Removed by Filter > 500 or Actual Rows > 1,000", "Generic 'high DBLoad' CPU spike"],
      ["Column Ordering Rule", "Equality (tenant_id) -> Sort (created_at DESC) -> INCLUDE", "Single-column guesses causing index bloat"],
      ["Production Lock Safety", "CREATE INDEX CONCURRENTLY + IF NOT EXISTS", "Risk of blocking table writes during deploy"],
    ],
    faqs: [
      {
        q: "How should columns be ordered in a Postgres composite index?",
        a: "Place equality (=) columns like tenant_id or status first, followed by range/sort columns (created_at DESC), and append non-filtered select columns inside INCLUDE (...).",
      },
      {
        q: "What does Rows Removed by Filter mean in EXPLAIN ANALYZE?",
        a: "It shows how many rows Postgres loaded from disk or shared buffers and immediately discarded—high numbers indicate a missing or poorly ordered index.",
      },
      {
        q: "Can a partial index shrink index size and speed up writes?",
        a: "Yes. Adding WHERE deleted_at IS NULL or WHERE status = 'pending' skips irrelevant historical rows and keeps hot B-tree pages resident in RAM.",
      },
      {
        q: "Why did Postgres ignore my existing index?",
        a: "Common causes include non-sargable functions on the column, implicit type casts (text vs uuid), or planner row-count estimates making a Seq Scan look cheaper.",
      },
      {
        q: "Does PlanMint check for SELECT * preventing Index-Only Scans?",
        a: "Yes. Rule PLN-09 flags SELECT * queries paired with heavy Heap Fetches or wide rows and suggests explicit projection plus INCLUDE columns.",
      },
    ],
  },
  {
    slug: "explain-analyze-buffers-guide",
    title: "EXPLAIN (ANALYZE, BUFFERS) Guide: Shared Read vs Hit & Heap Fetches",
    description:
      "Decode shared hit, shared read, temp read/written blocks, and actual loops to pinpoint true Postgres I/O bottlenecks.",
    summary:
      "Running EXPLAIN ANALYZE without BUFFERS hides whether a 40ms query hit RAM or hammered disk storage. PlanMint inspects Shared Read vs Hit ratios and Heap Fetches to recommend VACUUM, covering indexes, and work_mem tuning.",
    competitor: "explain.dalibo.com / PgHero",
    competitorRule:
      "Choose Dalibo or PgHero if you want an interactive browser flamegraph or basic Rails/Heroku table stats; choose PlanMint whenever you need automated DDL synthesis, CI/CD pass/fail exit codes, and an MCP/x402 API for AI coding agents.",
    pitfalls: [
      "Omitting BUFFERS when benchmarking queries—warm OS cache hides queries that read 100MB+ per call under cold production load.",
      "Ignoring Heap Fetches > 10,000 on Index Only Scans caused by an unvacuumed visibility map.",
      "Treating total execution time alone as healthy when Loops = 1,200 multiplies a 0.3ms inner scan into 360ms.",
    ],
    rows: [
      ["Recommended Command", "EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)", "Plain EXPLAIN without ANALYZE or BUFFERS"],
      ["Cache Hit Target", ">= 99% shared hit ratio on OLTP hot paths", "Unmeasured disk thrashing"],
      ["Visibility Map Fix", "VACUUM (ANALYZE) + lower autovacuum_vacuum_scale_factor", "Blindly upgrading RDS instance tier"],
    ],
    faqs: [
      {
        q: "What is the difference between Shared Hit and Shared Read?",
        a: "Shared Hit means the 8KB page was already in PostgreSQL shared_buffers; Shared Read means Postgres had to fetch it from OS page cache or physical disk.",
      },
      {
        q: "How many bytes is one Postgres buffer block?",
        a: "By default each PostgreSQL block is 8 KB, so 10,000 shared read blocks equals roughly 80 MB of storage reads for a single query execution.",
      },
      {
        q: "Why does Index Only Scan still show Heap Fetches?",
        a: "Postgres checks the visibility map to confirm tuples are visible to all transactions. When pages are dirty and not yet vacuumed, it falls back to heap fetches.",
      },
      {
        q: "Should I run EXPLAIN ANALYZE on INSERT/UPDATE/DELETE in production?",
        a: "Wrap write queries inside BEGIN; EXPLAIN (ANALYZE, BUFFERS) ...; ROLLBACK; so the mutation actually executes for accurate timing without persisting changes.",
      },
      {
        q: "Can PlanMint compute exact MB read from block counts?",
        a: "Yes. PlanMint multiplies 8KB blocks automatically and reports cache hit percentage and disk spill sizes in MB.",
      },
    ],
  },
  {
    slug: "postgres-sort-external-merge-disk-spill",
    title: "Fix Postgres 'Sort Method: external merge Disk' & Hash Batch Spills",
    description:
      "Calculate exact per-query SET LOCAL work_mem sizing and index-ordered scans to eliminate slow temp-file disk spills.",
    summary:
      "When an ORDER BY or Hash Join exceeds Postgres's default 4MB work_mem, execution spills to temporary disk files and latency jumps 5x–30x. PlanMint parses Sort Space Used and Hash Batches to emit safe SET LOCAL work_mem values and sort-eliminating indexes.",
    competitor: "PGTune / Enterprise DBA Retainers",
    competitorRule:
      "Choose PGTune for initial postgresql.conf cluster defaults after provisioning a server; choose PlanMint whenever a specific query is spilling to external disk and needs exact SET LOCAL work_mem sizing or a composite ORDER BY index.",
    pitfalls: [
      "Cranking global work_mem to 256MB across 200 concurrent connections, risking Linux OOM-killer crashes.",
      "Using OFFSET 50000 with ORDER BY created_at DESC, forcing Postgres to sort and discard 50,000 rows on every page turn.",
      "Missing a trailing DESC/ASC index column that lets Postgres read pre-sorted tuples with zero Sort node.",
    ],
    rows: [
      ["Disk Spill Trigger", "Sort Space Type: Disk or Hash Batches > 1", "Silent temp_bytes explosion on EBS/NVMe"],
      ["Safe Memory Tuning", "Transaction-scoped SET LOCAL work_mem = '32MB'", "Risky global postgresql.conf OOM multiplier"],
      ["Pagination Fix", "Keyset WHERE (created_at, id) < ($1, $2) LIMIT 25", "Linearly degrading OFFSET N scans"],
    ],
    faqs: [
      {
        q: "Why does Postgres default work_mem to only 4MB?",
        a: "Because work_mem applies per sort or hash node per concurrent connection—a single complex query can allocate multiple work_mem chunks simultaneously.",
      },
      {
        q: "How do I size SET LOCAL work_mem safely?",
        a: "Inspect Sort Space Used (in kB) from EXPLAIN ANALYZE, multiply by 2x for headroom (rounded up to 16MB/32MB/64MB), and apply SET LOCAL work_mem only inside that reporting transaction.",
      },
      {
        q: "Can an index eliminate the Sort node completely?",
        a: "Yes. Creating an index matching the WHERE equality columns followed by the ORDER BY column and direction enables an Index Scan with zero sorting.",
      },
      {
        q: "What causes Hash Batches > 1 in a Hash Join?",
        a: "The build-side hash table did not fit in work_mem, forcing Postgres to partition rows into temporary disk batches.",
      },
      {
        q: "Does PlanMint also detect deep OFFSET pagination?",
        a: "Yes. Rule PLN-07 catches OFFSET >= 500 in SQL and provides a drop-in keyset cursor rewrite.",
      },
    ],
  },
  {
    slug: "supabase-slow-query-index-advisor",
    title: "Supabase & Neon Slow Query Advisor: RLS + JSONB + N+1 Plan Fixes",
    description:
      "Fix slow PostgREST queries, unindexed JSONB @> filters, ILIKE '%term%' scans, and nested-loop N+1 explosions in Postgres.",
    summary:
      "Adding Supabase RLS policies or filtering JSONB metadata without matching indexes turns 2ms API calls into 1,200ms timeouts. PlanMint flags Nested Loop amplification, unindexed JSONB/trigram predicates, and cardinality misestimates in seconds.",
    competitor: "Supabase Dashboard Query Performance / New Relic",
    competitorRule:
      "Choose Supabase's built-in Query Performance tab for quick top-10 pg_stat_statements sorting inside the web console; choose PlanMint whenever you want automated EXPLAIN ANALYZE parsing, GIN/trigram DDL generation, and pre-merge CI regression checks.",
    pitfalls: [
      "Filtering metadata->>'org' or metadata @> '{\"plan\":\"pro\"}' without a GIN (metadata jsonb_path_ops) index.",
      "Running ILIKE '%search%' across 200k rows without pg_trgm gin_trgm_ops, causing full table scans on every keystroke.",
      "Nested Loop joins executing 1,000+ inner loops due to 10x–100x stale planner row estimates.",
    ],
    rows: [
      ["JSONB Containment (@>)", "CREATE INDEX CONCURRENTLY ... USING GIN (col jsonb_path_ops)", "Full heap scan parsing JSONB per row"],
      ["Substring Search (ILIKE)", "CREATE EXTENSION pg_trgm + gin_trgm_ops index", "100% CPU lock on autocomplete typing"],
      ["N+1 / Nested Loop", "ANALYZE + CTE / ANY($1) batching or Hash Join", "O(N) round-trip latency amplification"],
    ],
    faqs: [
      {
        q: "Which GIN operator class is faster for JSONB @> queries?",
        a: "jsonb_path_ops creates a smaller, faster GIN index specifically optimized for @> containment queries compared to the default jsonb_ops.",
      },
      {
        q: "How do I speed up ILIKE '%keyword%' queries in Supabase?",
        a: "Enable the pg_trgm extension and create a GIN index with gin_trgm_ops on the text column.",
      },
      {
        q: "Why do Nested Loops become slow on multi-tenant tables?",
        a: "When the outer node returns far more rows than the planner estimated (stale ANALYZE stats), Postgres picks Nested Loop instead of Hash Join and loops hundreds or thousands of times.",
      },
      {
        q: "Can I run PlanMint inside GitHub Actions before deploying migrations?",
        a: "Yes. Use npx -y github:gewenbo01-debug/planmint-x402 --audit path/to/plan.json in CI to fail builds on unindexed Seq Scans or disk spills.",
      },
      {
        q: "How does PlanMint price API calls for autonomous agents?",
        a: "Human web previews and CLI local scans are free; remote x402 API calls cost $0.002–$0.003 USDC on Base with zero accounts or API keys.",
      },
    ],
  },
];
