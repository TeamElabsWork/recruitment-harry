import { randomBytes } from "node:crypto";
import { applicationSchema } from "@/lib/validation/application";
import { DatabaseNotConfiguredError, getPool } from "@/lib/server/db";

/**
 * POST /api/recruitment
 * Validates an application on the server, then stores it in Postgres.
 * The client is told "submitted" only after the database confirms the insert.
 */

const MAX_BODY_BYTES = 32 * 1024;

// Best-effort in-memory rate limit (per server instance). Serverless hosts
// run several instances, so put a platform rate limit / WAF rule in front too.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return recent.length > MAX_PER_WINDOW;
}

function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

function json(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function makeReference() {
  // Unambiguous characters only (no 0/O, 1/I).
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let s = "";
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return `EL-${s.slice(0, 3)}-${s.slice(3)}`;
}

export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.includes("application/json")) {
    return json(415, { ok: false, error: "unsupported_media_type", message: "Send the application as JSON." });
  }

  // Same-origin check: browsers always send Origin on cross-site POSTs.
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) {
    return json(403, { ok: false, error: "forbidden", message: "Applications must be sent from this site." });
  }

  // Skipped in development, where every local request shares one key.
  if (process.env.NODE_ENV === "production" && rateLimited(clientIp(req))) {
    return json(429, { ok: false, error: "rate_limited", message: "Too many attempts. Please wait a few minutes and try again." });
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: "too_large", message: "That application is too long to send." });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "bad_json", message: "The application could not be read." });
  }

  // Honeypot: a hidden field real visitors never fill. Reply as if accepted, store nothing.
  if (body && typeof body === "object" && "website" in body && (body as { website?: unknown }).website) {
    return json(200, { ok: true, reference: makeReference(), name: "" });
  }

  const parsed = applicationSchema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fields[key] ??= issue.message;
    }
    return json(422, { ok: false, error: "invalid", message: "Some answers need another look.", fields });
  }

  const a = parsed.data;
  const reference = makeReference();

  try {
    const pool = getPool();
    await pool.query(
      `insert into applications (
         reference, full_name, roll_number, roll_number_key, email, email_key, phone,
         year_of_study, branch, house, subdomains, skills, experience, projects,
         portfolio_url, interests, why_join, learn, contribute, consent_at
       ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19, now())`,
      [
        reference,
        a.fullName,
        a.rollNumber,
        a.rollNumber.replace(/\s+/g, "").toUpperCase(),
        a.email,
        a.email.toLowerCase(),
        a.phone,
        a.year,
        a.branch,
        a.house,
        a.subdomains,
        a.skills,
        a.experience || null,
        a.projects || null,
        a.portfolio || null,
        a.interests || null,
        a.whyJoin,
        a.learn,
        a.contribute,
      ],
    );
    return json(201, { ok: true, reference, name: a.fullName.split(/\s+/)[0] });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      console.error("[recruitment] DATABASE_URL is not set; application not stored.");
      return json(503, {
        ok: false,
        error: "not_configured",
        message: "Applications are not open yet: the recruitment archive is not connected. Please try again later.",
      });
    }
    const code = (err as { code?: string; constraint?: string }).code;
    if (code === "23505") {
      const constraint = (err as { constraint?: string }).constraint ?? "";
      const field = constraint.includes("roll") ? "rollNumber" : "email";
      return json(409, {
        ok: false,
        error: "duplicate",
        message:
          field === "email"
            ? "An application with this email address is already in the archive."
            : "An application with this roll number is already in the archive.",
        fields: { [field]: "Already received. Each student may apply once." },
      });
    }
    console.error("[recruitment] insert failed:", code ?? (err as Error).message);
    return json(500, { ok: false, error: "server", message: "The archive could not record your application. Please try again." });
  }
}
