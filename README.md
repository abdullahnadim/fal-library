# Fashion Asia Limited — Digital Library

**Northern Tosrifa Group (NTG)** — Enterprise B2B Fabric Catalog & Digital Swatch Management Platform.

This application digitizes physical fabric swatch hangers into a searchable, visual, buyer-ready digital library with technical specification sheets, multi-image galleries, PDF spec sheet export, role-based administration, and bulk spreadsheet import.

---

## Key Features

### Client-Facing Digital Fabric Library (`/library`)
- **Corporate Identity**: Built with Northern Tosrifa Group & Fashion Asia Limited branding ([Logo](public/brand/fal-logo.png)), clean `#17234B` Navy / `#F4F5F7` neutral B2B palette, and responsive desktop/tablet/mobile layouts.
- **Category Sidebar**: Independently scrollable dynamic category navigation with mobile slide-out drawer and live published fabric counts.
- **Multi-Field Search & Dynamic Filters**:
  - Instant and submit search across Reference Number (`TIL-6345`), Composition (`53% Cotton`), GSM (`200 GSM`), Color (`Green`), Construction (`Waffle`), Yarn Count, Style, and Machine Specifications.
  - Dynamic technical filters populated strictly from published database records (Construction, Composition, Color, GSM range, Yarn Count, Finished Width, Diameter, Gauge).
- **Grid & Compact List Views**: Quick-view modal, pagination, and full clickable fabric cards.
- **Fabric Detail Specification Sheet (`/library/fabric/[slug]`)**:
  - High-resolution multi-image gallery (Main Swatch, Close-up Texture, Full Hanger, Hanger Label, Additional Angle) with click-to-zoom lightbox and raw color fidelity.
  - Two-column technical specification table showing only verified, populated fields in their original recorded units.
  - Previous/Next navigation, Related Fabrics, Print layout (`@media print`), and downloadable PDF Specification Sheet (`/api/fabrics/[slug]/pdf`).

### Admin Panel (`/admin`)
- **Role-Protected Access**: Protected by signed `httpOnly` JWT sessions (`ADMIN` vs `CLIENT`). Clients cannot view unpublished (`DRAFT` / `ARCHIVED`) records or access `/admin` or `/api/admin/*`.
- **Dashboard (`/admin`)**: Total, Published, Draft, Archived, Category counts, and recently added/updated records.
- **9-Section Fabric Editor (`/admin/fabrics/new`, `/admin/fabrics/[id]/edit`)**:
  - Supports partial records with unique `referenceNumber` validation.
  - Multi-image upload (JPG, JPEG, PNG, WebP) preserving originals in `public/uploads/originals/` and generating high-resolution optimized WebP display images in `public/uploads/fabrics/` via `sharp`.
  - Primary image selector, image type classification, reordering, and live client preview.
  - **Integration-Ready AI OCR Hook**: Upload a physical hanger label photograph. If `OCR_PROVIDER` and `AI_OCR_API_KEY` are configured, fields populate as unverified drafts for human verification; otherwise the label image is attached for manual entry without fabricating data.
- **Category Management (`/admin/categories`)**: Create, rename, edit, reorder, toggle visibility, and delete categories.
- **Bulk Import (`/admin/import`)**: Download CSV or Excel (`.xlsx`) templates, preview uploaded spreadsheets with row-level validation and duplicate `referenceNumber` detection (both in-file and against DB), and confirm valid rows.
- **Configurable Access Control (`/admin/settings`)**: Switch between `PUBLIC` (read-only), `PASSWORD` (shared buyer passcode), and `AUTHENTICATED` (account login required), toggle PDF export, and manage corporate contact metadata.

---

## Local Development Setup

### Prerequisites
- Node.js 20+ (tested on Node 24.15.0)
- pnpm (`pnpm install --config.strict-dep-builds=false`)

### 1. Configure Environment & Database (Zero-Config SQLite)
Copy `.env.example` to `.env` and set a strong `AUTH_SECRET` (required in production):
```bash
cp .env.example .env
pnpm install --config.strict-dep-builds=false
pnpm exec prisma generate
pnpm exec prisma db push
```

Seed categories, the `TIL-6345` hanger sample, clearly marked `[DEMO]` records, and the initial admin account:
```bash
# Optionally specify SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in .env.
# If SEED_ADMIN_PASSWORD is omitted, a one-time random password is generated and printed once.
pnpm run db:seed
```

### 2. Start Locally
```bash
pnpm run dev
```
Open `http://localhost:3000/library` (or `/admin` to sign in).

---

## Deploying Online (Vercel / Render / Railway / Docker)

The project automatically switches Prisma to PostgreSQL (`prisma/schema.postgresql.prisma`) during `postinstall` and `build` whenever `DATABASE_URL` begins with `postgres://` or `postgresql://`.

### Option A: Vercel + Managed PostgreSQL (Neon / Supabase / Vercel Postgres)
1. Provision a PostgreSQL database and copy its connection string.
2. In your hosting dashboard, set the required Environment Variables:
   - `DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/fal_digital_library?schema=public"`
   - `AUTH_SECRET` (generate a 64-char hex secret, e.g. `openssl rand -hex 32`)
   - `NEXT_PUBLIC_APP_URL="https://your-domain.com"`
   - Optional: `OCR_PROVIDER="openai"` and `AI_OCR_API_KEY`
3. Deploy the repository — `pnpm run build` automatically prepares PostgreSQL, generates Prisma Client, and builds Next.js.
4. Push schema & seed your initial admin account once against the production database:
   ```bash
   DATABASE_URL="postgresql://..." pnpm exec prisma db push --schema=prisma/schema.postgresql.prisma
   DATABASE_URL="postgresql://..." SEED_ADMIN_PASSWORD="YourStrongPassword" pnpm run db:seed
   ```
> **Image Storage Note for Serverless Hosting:** Ephemeral serverless hosts (such as Vercel) do not persist writes to `public/uploads/`. For production image uploads on serverless platforms, mount persistent storage or adapt `src/app/api/admin/fabrics/[id]/images/route.ts` to upload to S3, Cloudflare R2, or Supabase Storage. Container hosts (Render, Railway, Fly.io, or a VPS with Docker) can mount a persistent volume at `/app/public/uploads`.

### Option B: Docker PostgreSQL
1. Set `POSTGRES_PASSWORD` in `.env` and start PostgreSQL:
   ```bash
   docker compose up -d
   ```
2. Set `DATABASE_URL` in `.env` to your PostgreSQL connection string, run `pnpm run build`, push schema, seed, and start with `pnpm run start`.

---

## Verification Scripts
```bash
pnpm run typecheck
pnpm run lint
pnpm run build
```
