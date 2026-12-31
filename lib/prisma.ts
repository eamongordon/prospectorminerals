import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

// The build prerenders pages in several worker processes at once. Each one is kept to a
// couple of connections so a deploy can't use up the database the live site is running on.
function getBuildDatasourceUrl() {
  if (process.env.NEXT_PHASE !== "phase-production-build" || !process.env.DATABASE_URL) {
    return undefined;
  }
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.set("connection_limit", "2");
  url.searchParams.set("pool_timeout", "60");
  return url.toString();
}

const buildDatasourceUrl = getBuildDatasourceUrl();

const prisma = global.prisma || new PrismaClient(buildDatasourceUrl ? { datasourceUrl: buildDatasourceUrl } : undefined);

if (process.env.NODE_ENV === "development") global.prisma = prisma;

export default prisma;
