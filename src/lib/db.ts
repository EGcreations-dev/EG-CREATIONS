import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Sur Clever Cloud, la base PostgreSQL liée à l'application fournit POSTGRESQL_ADDON_URI : on s'en sert
 * quand DATABASE_URL n'est pas défini. Le nombre de connexions reste sous la limite de l'offre, qui est
 * partagée entre l'instance en service, le build et la nouvelle instance pendant un déploiement.
 */
function databaseUrl(): string | undefined {
  if (process.env.DATABASE_URL) return undefined; // Prisma lit DATABASE_URL lui-même
  const uri = process.env.POSTGRESQL_ADDON_URI;
  if (!uri) return undefined;
  const url = new URL(uri);
  const max = Number(process.env.POSTGRESQL_ADDON_MAX_CONNECTIONS);
  if (!url.searchParams.has("connection_limit") && max > 0) {
    url.searchParams.set("connection_limit", String(Math.max(1, Math.floor(max / 3))));
  }
  return url.toString();
}

const datasourceUrl = databaseUrl();

export const db = globalForPrisma.prisma ?? new PrismaClient(datasourceUrl ? { datasourceUrl } : undefined);

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
