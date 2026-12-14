# E Labs: The Chamber of Innovation

The recruitment site for E Labs: an interactive 3D chamber, the four houses,
the society's legacy, its projects, a short sorting quiz and the application
diary.

> Four Houses. Infinite Possibilities. One E Labs.

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local   # then set DATABASE_URL (see below)
npm run dev                  # http://localhost:3000
```

The site runs without a database. The application form then answers
"applications are not open yet" and stores nothing.

Useful URL flags while developing:

| Flag | Effect |
| --- | --- |
| `?quality=low\|medium\|high` | Lock the 3D quality tier (turns off automatic downgrades) |
| `?lite` | Lightweight mode: no WebGL hero, illustrated fallback |

## Database (applications)

Applications are stored in PostgreSQL. Neon, Supabase or any Postgres 14+ works.

1. Create a database and copy its connection string.
2. Put it in `.env.local` as `DATABASE_URL=...`. It is read only on the server
   by `src/app/api/recruitment/route.ts`; never prefix it with `NEXT_PUBLIC_`.
3. Create the table:

   ```bash
   psql "$DATABASE_URL" -f db/schema.sql
   ```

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
| `db/schema.sql` | Database schema |

See [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md) for the content and assets the
society needs to supply. See [IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md)
for build status and verification notes.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```
