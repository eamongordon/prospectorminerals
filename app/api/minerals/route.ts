import { fetchMinerals } from "@/lib/fetchers";
import { cacheLife, cacheTag } from "next/cache";

// Cached as a JSON string, keyed by the query, so repeat searches skip the database.
async function getCachedResults(query: Parameters<typeof fetchMinerals>[0]) {
    "use cache";
    cacheLife("content");
    cacheTag("minerals");
    return JSON.stringify(await fetchMinerals(query));
}

export async function GET(req: Request) {
    // read the request outside the try block so the error handler only sees real failures
    const { searchParams } = new URL(req.url);
    try {

        const filterObj = searchParams.get("filter") ? JSON.parse(searchParams.get("filter")!) : undefined;
        const cursor = searchParams.get("cursor") ? parseInt(searchParams.get("cursor")!) : undefined;
        const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : undefined;
        const sortObj = searchParams.get("sortBy") && searchParams.get("sort")
            ? { property: searchParams.get("sortBy")!, order: searchParams.get("sort")! as "asc" | "desc" }
            : undefined;
        const fieldset = searchParams.get("fieldset") || "display";

        const body = await getCachedResults({ filterObj, cursor, limit, sortObj, fieldset });

        return new Response(body, { headers: { "Content-Type": "application/json" } });
    } catch (error) {
        console.error("Error fetching minerals:", error);
        return Response.json({ error: "Failed to fetch minerals" }, { status: 500 });
    }
}