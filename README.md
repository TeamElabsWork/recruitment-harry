# E Labs: The Chamber of Innovation

The recruitment site for E Labs: an interactive 3D chamber, the four houses,
the society's legacy, its projects, a short sorting quiz and the application
diary.

> Four Houses. Infinite Possibilities. One E Labs.

## Run it locally

Requires Node.js 20.19+, 22.12+, or 24+.

```bash
npm install
Copy-Item .env.example .env.local  # then set DATABASE_URL (see below)
npm run dev                  # http://localhost:3000
```

The site runs without a database. The application form then answers
"applications are not open yet" and stores nothing.

Useful URL flags while developing:

| Flag | Effect |
| --- | --- |
| `?quality=low\|medium\|high` | Lock the 3D quality tier (turns off automatic downgrades) |
| `?lite` | Lightweight mode: no WebGL hero, illustrated fallback |

## Prisma and PostgreSQL

The project uses Prisma ORM 7 with PostgreSQL. Supabase and Neon connection
strings are supported.

1. Copy your database provider's connection string into `DATABASE_URL` in
   `.env.local`. Next.js and Prisma load it through `@next/env`. Shell
   environment variables take precedence.
2. For a new database, run [db/schema.sql](db/schema.sql), followed by
   [db/house-catalog.sql](db/house-catalog.sql), using your provider's SQL
   editor. The second script populates the four houses and fifteen domains.
3. Run `npm run db:generate` and `npm run dev`. Client generation also runs
   during installation and before production builds.

The Prisma schema maps the application, house and domain tables. The
read-only `GET /api/houses` endpoint returns the stored catalog. The site uses
`src/config/house-catalog.json` for its visual experience, including when no
database is connected. After editing the catalog, run `npm run catalog:sql`
to regenerate the SQL seed and `npm run catalog:check` to check it.

For an existing database with the earlier house categories, review and run
`db/house-categories-upgrade.sql` before accepting new applications. It
retains old values for review. Existing applications are not reassigned.

Prisma 7 uses `prisma.config.ts` for CLI connections and the PostgreSQL
adapter for runtime queries. If adopting Prisma Migrate for an existing
database, establish a migration baseline first. Review planned migrations
before applying them to a live database.

What the API does:

- validates every field again on the server with the same Zod schema the form
  uses (`src/lib/validation/application.ts`);
- allows one application per email address and per roll number (enforced by
  unique constraints in the database);
- rejects cross-site posts and oversized bodies, rate-limits to 5 attempts per
  10 minutes per IP (in production) and includes a honeypot field;
- reports success only after the database confirms the insert, then returns a
  reference such as `EL-7KQ-M4X`.

The in-memory rate limit applies per server instance. On serverless hosting,
add a platform rate-limit or firewall rule in front of `/api/recruitment` too.

To read applications, query the `applications` table with your provider's SQL
console, or connect a spreadsheet or BI tool with a read-only role.

## Where things live

| Path | What |
| --- | --- |
| `src/config/` | All editorial content, house data, quiz questions. Placeholders are marked |
| `src/components/hero`, `chamber`, `experience` | The 3D chamber, gate and scroll choreography |
| `src/components/map`, `houses`, `legacy`, `projects`, `sorting`, `recruitment` | Page sections, in story order |
| `src/lib/three`, `src/shaders` | Procedural textures, geometry and GLSL materials |
| `src/app/api/recruitment` | Application endpoint |
| `db/schema.sql`, `db/house-catalog.sql`, `prisma/schema.prisma` | PostgreSQL setup, house catalog and Prisma models |
| `src/config/house-catalog.json` | House identities, domain grouping and visual content |
| `src/app/api/houses` | Stored house catalog endpoint |

See [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md) for the content and assets the
society needs to supply. See [IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md)
for build status and verification notes.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```
