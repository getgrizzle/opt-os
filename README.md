# ContentOpt - Content Performance Optimization Platform

An internal agency tool for monitoring website content performance and generating AI-powered content refresh recommendations.

## Architecture

- **Frontend**: Next.js 15 (App Router) with TypeScript and Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **AI**: Anthropic Claude API for content analysis
- **Integrations**: Webflow API, Google Search Console API

## Project Structure

```
src/
├── app/
│   ├── (auth)/login/         # Login page
│   ├── (dashboard)/          # Main app pages (Dashboard, Opportunities, Suggestions, Settings)
│   └── api/                  # API routes (sites, pages, collect, opportunities, suggestions)
├── components/
│   ├── dashboard/            # Dashboard stats & pages table
│   ├── opportunities/        # Opportunity detection results
│   ├── suggestions/          # AI suggestion review & approval
│   ├── layout/               # Sidebar & header
│   └── ui/                   # Reusable UI components
├── lib/
│   ├── integrations/         # External API integrations (Webflow, GSC, Claude)
│   ├── services/             # Business logic (data collection, opportunity detection)
│   └── supabase/             # Supabase client configuration
├── types/                    # TypeScript type definitions
└── middleware.ts             # Auth middleware
supabase/
└── migrations/               # Database schema SQL
```

## Setup

### 1. Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project
- Webflow API token and site ID
- Google Search Console API credentials (service account)
- Anthropic API key

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

Copy the example env file and fill in your credentials:

```bash
cp .env.local.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`
- `WEBFLOW_API_TOKEN` / `WEBFLOW_SITE_ID`
- `GOOGLE_CLIENT_EMAIL` / `GOOGLE_PRIVATE_KEY`
- `ANTHROPIC_API_KEY`
- `CRON_SECRET` (any random string for securing cron endpoints)

### 4. Set Up Database

Run the migration SQL in your Supabase SQL editor:

```bash
# Copy contents of supabase/migrations/001_initial_schema.sql
# Paste into Supabase Dashboard → SQL Editor → Run
```

### 5. Create a User

In Supabase Dashboard → Authentication → Users → Add User (email/password).

### 6. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in.

## Usage Workflow

1. **Settings**: Add your site (domain, Webflow API key, GSC property URL)
2. **Dashboard**: Click "Sync Data" to pull pages from Webflow and metrics from GSC
3. **Opportunities**: Click "Run Detection" to identify pages needing updates
4. **Opportunities**: Click "Generate Suggestions" on any detected opportunity
5. **Suggestions**: Review AI-generated content update recommendations, approve or reject

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/api/sites` | List/create monitored sites |
| GET | `/api/pages?site_id=` | List pages with metrics for a site |
| POST | `/api/collect` | Trigger data collection for a site |
| GET/POST | `/api/opportunities?site_id=` | List/detect opportunities |
| GET/POST/PATCH | `/api/suggestions` | List/generate/review suggestions |

## Database Schema

- **sites** - Client websites being monitored
- **pages** - Individual URLs with content snapshots
- **performance_metrics** - Time-series data from GSC/GA4
- **opportunities** - Flagged pages needing content updates
- **update_suggestions** - AI-generated content recommendations
- **update_history** - Tracking implemented changes and results

## Deployment

Recommended: Deploy to [Vercel](https://vercel.com)

```bash
npm run build
```

Set all environment variables in Vercel dashboard. For scheduled data collection, set up a Vercel Cron Job or external cron service to POST to `/api/collect` with the `x-cron-secret` header.

## Phase 2 Roadmap

- [ ] GA4 integration
- [ ] Push approved updates to Webflow as drafts
- [ ] Before/after performance tracking
- [ ] Multi-site support
- [ ] WordPress API integration
- [ ] Client-facing reports
- [ ] Automated scheduled collection (Vercel Cron)
