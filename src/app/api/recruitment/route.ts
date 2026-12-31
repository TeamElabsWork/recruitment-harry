import { randomBytes } from "node:crypto";
import { applicationSchema } from "@/lib/validation/application";
import { DatabaseNotConfiguredError, getPrisma } from "@/lib/server/db";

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
    await getPrisma().application.create({
      data: {
        reference,
        fullName: a.fullName,
        rollNumber: a.rollNumber,
        rollNumberKey: a.rollNumber.replace(/\s+/g, "").toUpperCase(),
        email: a.email,
        emailKey: a.email.toLowerCase(),
        phone: a.phone,
        yearOfStudy: a.year,
        branch: a.branch,
        house: a.house,
        subdomains: a.subdomains,
        skills: a.skills,
        experience: a.experience || null,
        projects: a.projects || null,
        portfolioUrl: a.portfolio || null,
        interests: a.interests || null,
        whyJoin: a.whyJoin,
        learn: a.learn,
        contribute: a.contribute,
        consentAt: new Date(),
      },
    });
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
    const databaseError = err as { code?: string; meta?: { target?: unknown } };
    const target = JSON.stringify(databaseError.meta?.target ?? "");
    if (databaseError.code === "P2002" && /email|roll/i.test(target)) {
      const field = /roll/i.test(target) ? "rollNumber" : "email";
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
    console.error("[recruitment] insert failed:", databaseError.code ?? (err as Error).message);
    return json(500, { ok: false, error: "server", message: "The archive could not record your application. Please try again." });
  }
}
