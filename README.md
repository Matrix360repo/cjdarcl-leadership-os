# CJD Leadership OS — V5.0

**Matrix360 · HIOF-Governed Intelligence Platform**  
Built on Next.js 14 · TypeScript · Supabase PostgreSQL · pgvector · OpenAI

---

## Overview

CJD Leadership OS V5.0 is a secure, server-rendered intelligence platform for CJD ARCL (Container Junction Dedicated — Advance Rail Container Logistics). It provides multi-agent AI analysis governed by the patented HIOF (Hybrid Intelligence Operating Framework) architecture, with full source transparency, GVM-700 governance validation, and streaming conversational intelligence.

**13 specialist AI agents** · **25+ database tables** · **Full Company Intelligence Brain** · **No client-side API keys**

---

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | 18.17+ | LTS recommended |
| npm | 9+ | Included with Node |
| Supabase CLI | latest | `npm i -g supabase` |
| A Supabase project | — | Free tier works for dev |
| OpenAI API key | — | GPT-4o + text-embedding-3-small |
| Git | any | For deployment |

---

## 16-Step Deployment Guide

### Step 1 — Clone or unzip the project

```bash
# If delivered as ZIP:
unzip CJDARCL-Leadership-OS-V5.zip
cd CJDARCL-Leadership-OS-V5

# Or from git:
git clone <your-repo-url>
cd CJDARCL-Leadership-OS-V5
```

---

### Step 2 — Install dependencies

```bash
npm install
```

Expected packages: Next.js 14, Supabase JS v2, OpenAI v4, TypeScript, Tailwind CSS, and ts-node for scripts.

---

### Step 3 — Create Supabase project

1. Go to [supabase.com](https://supabase.com) → New Project
2. Choose your organisation, give the project a name (e.g. `cjd-leadership-os`)
3. Set a strong database password — **save it**
4. Select a region close to your users (Asia South 1 for India)
5. Wait for provisioning (~2 minutes)

---

### Step 4 — Enable the pgvector extension

In your Supabase project dashboard:

1. Go to **Database** → **Extensions**
2. Search for `vector`
3. Toggle **pgvector** to **Enabled**

Alternatively, run in the SQL editor:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

---

### Step 5 — Configure environment variables

```bash
cp .env.example .env.local
```

Open `.env.local` and fill in every value:

```env
# Supabase — get from Project Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_KEY=your-service-role-key   # never expose client-side

# OpenAI — MUST be a fresh key; revoke any key previously used client-side
OPENAI_API_KEY=sk-...

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

> **Security rule:** `SUPABASE_SERVICE_KEY` and `OPENAI_API_KEY` are server-only variables. They must never appear in `NEXT_PUBLIC_*` variables or in any client-side bundle. V5.0 enforces this — all OpenAI calls are made from API route handlers.

---

### Step 6 — Run database migrations

The migration file creates all 25+ tables, enables pgvector indexes, and applies Row Level Security policies.

```bash
# Option A — Supabase CLI (recommended)
supabase db push --db-url "postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres"

# Option B — Supabase SQL editor
# Copy the contents of db/migrations/001_initial_schema.sql
# Paste into Supabase Dashboard → SQL Editor → Run
```

Verify in the **Table Editor** that you see tables including: `agents`, `sessions`, `messages`, `brain_facts`, `brain_passages`, `brain_entities`, `governance_logs`, `memory_entries`, etc.

---

### Step 7 — Seed the database

This seeds agent registry, governance policies, source priority hierarchy, and system configuration.

```bash
npx ts-node scripts/seed-db.ts
```

Expected output: 13 agents, 4 governance policies, 4 source priorities, 15 config entries.

---

### Step 8 — Prepare the Company Intelligence Brain data

The brain ingestion script reads from JSON files extracted from `CJDARCL_Company_Intelligence_Repository_v2.zip`.

1. Create a `brain-data/` directory at the project root
2. Extract the ZIP and copy these files into `brain-data/`:
   - `facts.json` (154 facts)
   - `sources.json` (314 sources)
   - `passages.json` (61 passages)
   - `entities.json` (14 entities)
   - `events.json` (9 events)
   - `scenarios.json` (3 scenarios)
   - `gaps.json` (18 gaps)

```bash
mkdir brain-data
# Copy the JSON files from the extracted ZIP into brain-data/
```

---

### Step 9 — Run brain ingestion

This generates OpenAI embeddings for each fact, passage, and entity, then upserts them into Supabase with pgvector columns.

```bash
npx ts-node scripts/ingest-brain.ts --source ./brain-data --batch 50
```

This will make API calls to OpenAI's embedding endpoint. Expected duration: 3–8 minutes depending on network speed. Cost: approximately $0.02–$0.05 USD.

---

### Step 10 — Verify brain ingestion

```bash
npx ts-node scripts/verify-brain.ts
```

Expected output: 7 test queries returning relevant results with similarity scores ≥ 0.5. Row counts should match expected values (154 facts, 61 passages, etc.).

---

### Step 11 — Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You should see the CJD Leadership OS interface load with the chat interface ready.

Test a query: *"What is the FY26 revenue for ARCL?"*

The response should:
- Stream token-by-token
- Show the routing agent badge
- Display GVM-700 governance validation
- Cite a source from the brain repository

---

### Step 12 — Run the stress test suite

```bash
npm run test:stress
```

This runs the 25-category stress test suite defined in `tests/stress/`. Review the report at `tests/stress/report.json`.

---

### Step 13 — Run the evaluation questions

```bash
npm run test:eval
```

This runs the 15 evaluation questions from Section 32 of the directive. Review `tests/eval/report.json` to verify agent routing accuracy, source attribution, and governance compliance.

---

### Step 14 — Build for production

```bash
npm run build
```

Resolve any TypeScript errors before proceeding. Common issues:
- Missing environment variables → check `.env.local`
- pgvector type mismatches → verify migration ran successfully
- Import errors → check `tsconfig.json` paths

---

### Step 15 — Deploy to Vercel

#### Option A — Vercel CLI

```bash
npm i -g vercel
vercel login
vercel --prod
```

#### Option B — Vercel Dashboard

1. Push your code to GitHub/GitLab/Bitbucket
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Configure environment variables in **Project Settings → Environment Variables**:

| Variable | Value | Environment |
|----------|-------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | your URL | All |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon key | All |
| `SUPABASE_SERVICE_KEY` | your service key | Production + Preview |
| `OPENAI_API_KEY` | your key | Production + Preview |
| `NEXT_PUBLIC_APP_URL` | your Vercel URL | Production |
| `NODE_ENV` | production | Production |

4. Deploy

#### Supabase + Vercel Marketplace Integration (optional)

For seamless env var management:
1. In Vercel project → **Integrations** → Search "Supabase"
2. Install the Supabase integration
3. Connect your Supabase project — env vars populate automatically

---

### Step 16 — Post-deployment verification

After deployment, verify the live instance:

1. **Health check:** `GET https://your-domain.com/api/agents` — should return the 13 agent list
2. **Brain check:** `GET https://your-domain.com/api/brain` — should return brain status
3. **Chat test:** Send the query *"Summarise ARCL's FY26 financial performance"*
   - Verify streaming works
   - Verify source citations appear
   - Verify GVM-700 governance badge shows
4. **Security check:** Verify no API keys appear in the browser network tab or page source

---

## Project Structure

```
CJDARCL-Leadership-OS-V5/
├── app/
│   ├── api/
│   │   ├── agents/        # Agent registry endpoints
│   │   ├── brain/         # Intelligence brain query endpoints
│   │   ├── chat/          # SSE streaming chat endpoint
│   │   ├── memory/        # Conversational memory endpoints
│   │   ├── research/      # Research coordination endpoint
│   │   └── tools/         # Tool execution endpoint
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── agents/
│   ├── financial-intelligence/
│   ├── strategy-navigator/
│   ├── operations-optimizer/
│   ├── commercial-intelligence/
│   ├── risk-sentinel/
│   ├── execution-tracker/
│   ├── evidence-curator/
│   ├── scenario-architect/
│   ├── research-coordinator/
│   ├── decision-advisor/
│   ├── governance-guardian/
│   ├── learning-curator/
│   └── synthesis-director/
│       # Each agent contains:
│       # agent.config.ts, system-prompt.md, SKILL.md,
│       # tools.ts, governance.ts, evaluation.test.ts
├── components/
│   ├── chat/
│   │   ├── ChatInterface.tsx
│   │   ├── ChatInterface.module.css
│   │   ├── MessageRenderer.tsx
│   │   └── MessageRenderer.module.css
│   ├── scenario/
│   │   ├── ScenarioControls.tsx
│   │   └── ScenarioControls.module.css
│   └── ui/
│       ├── AgentBadge.tsx
│       ├── AgentBadge.module.css
│       ├── GovernanceBadge.tsx
│       └── GovernanceBadge.module.css
├── db/
│   └── migrations/
│       └── 001_initial_schema.sql
├── lib/
│   ├── brain/index.ts
│   ├── db/client.ts
│   ├── governance/index.ts
│   ├── memory/index.ts
│   ├── orchestrator/index.ts
│   ├── streaming/index.ts
│   └── tools/financial.ts
├── scripts/
│   ├── ingest-brain.ts    # Brain ingestion with embeddings
│   ├── seed-db.ts         # Database seeding
│   └── verify-brain.ts    # Post-ingestion verification
├── tests/
│   ├── stress/            # 25-category stress test suite
│   └── eval/              # 15 evaluation questions
├── types/
│   └── index.ts
├── .env.example
├── .gitignore
├── next.config.js
├── package.json
├── postcss.config.js
├── tailwind.config.ts
└── tsconfig.json
```

---

## Security Notes

- **OpenAI API key:** Must be a fresh key. Any key previously used in client-side code (V4.x or earlier) must be revoked at [platform.openai.com/api-keys](https://platform.openai.com/api-keys). V5.0 makes all OpenAI calls server-side only.
- **Supabase service key:** Used only in `scripts/` and server-side code. Never set as `NEXT_PUBLIC_*`.
- **Row Level Security:** All Supabase tables have RLS enabled. The anon key is safe to expose client-side because RLS policies control data access.
- **No demo mode:** This application contains no demo mode, no hardcoded fallbacks, and no fabricated data. All intelligence is sourced from the ingested Company Intelligence Brain.

---

## Governance Architecture

Every response is validated by GVM-700 (Governance Validation Module 700) with four mandatory checks:

| Check | Description |
|-------|-------------|
| Source Attribution | All financial claims linked to a verifiable repository source |
| Financial Precision | Figures match repository baselines within 0.5% tolerance |
| Speculation Labelling | Projections clearly marked with confidence levels |
| Delegation Classification | Recommendations carry L0–L4 authority classification |

**Delegation levels:**
- **L0** — Board authority (≥₹5,000cr or M&A decisions)
- **L1** — MD/CEO authority (≥₹50cr)
- **L2** — VP-supervised (≥₹5cr)
- **L3–L4** — AI-agentive (routine, <₹5cr)

---

## Support

For deployment issues, contact the Matrix360 technical team. For HIOF architecture questions, refer to the patent specification and the agent `system-prompt.md` files.

---

*CJD Leadership OS V5.0 · Matrix360 · HIOF Patent Architecture · Ramjit Ray*
