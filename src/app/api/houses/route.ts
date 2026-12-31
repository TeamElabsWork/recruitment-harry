import { DatabaseNotConfiguredError, getPrisma } from "@/lib/server/db";

export async function GET() {
  try {
    const houses = await getPrisma().recruitmentHouse.findMany({
      orderBy: { sortOrder: "asc" },
      include: { domains: { orderBy: { sortOrder: "asc" } } },
    });
    return Response.json({ houses });
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return Response.json({ error: "not_configured" }, { status: 503 });
    }
    console.error("[houses] Could not read the house catalog.");
    return Response.json({ error: "server" }, { status: 500 });
  }
}
