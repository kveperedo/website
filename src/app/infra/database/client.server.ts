import { PrismaPg } from "@prisma/adapter-pg";

import { cacheForRequest } from "@/app/infra/request-context/request-context.server";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";
import { getBinding } from "@/lib/env";

export type DbTransactionClient = Prisma.TransactionClient;

const POOL_MAX_CONNECTIONS = 5;

export function getDb(): PrismaClient {
    const { connectionString } = getBinding("HYPERDRIVE");

    return cacheForRequest(
        "prisma-client",
        () =>
            new PrismaClient({
                adapter: new PrismaPg({ connectionString, max: POOL_MAX_CONNECTIONS }),
                log: ["warn", "error"],
            }),
    );
}

/** Runs a unit of work atomically. Services use this instead of importing Prisma directly. */
export function withTransaction<T>(fn: (tx: DbTransactionClient) => Promise<T>): Promise<T> {
    return getDb().$transaction(fn);
}
