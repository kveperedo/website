import { beforeEach, describe, expect, it, vi } from "vitest";

import { runWithRequestContext } from "@/app/infra/request-context/request-context.server";

const { adapterConfigurations, clientConfigurations, connectionString } = vi.hoisted(() => ({
    adapterConfigurations: [] as Array<{ connectionString: string; max: number }>,
    clientConfigurations: [] as Array<{ adapter: unknown }>,
    connectionString: { current: "postgres://primary" },
}));

vi.mock("@prisma/adapter-pg", () => ({
    PrismaPg: class MockPrismaPg {
        constructor(configuration: { connectionString: string; max: number }) {
            adapterConfigurations.push(configuration);
        }
    },
}));

vi.mock("@/generated/prisma/client", () => ({
    PrismaClient: class MockPrismaClient {
        constructor(configuration: { adapter: unknown }) {
            clientConfigurations.push(configuration);
        }
    },
}));

vi.mock("@/lib/env", () => ({
    getBinding: () => ({ connectionString: connectionString.current }),
}));

import { getDb } from "./client.server";

describe("getDb", () => {
    beforeEach(() => {
        adapterConfigurations.length = 0;
        clientConfigurations.length = 0;
        connectionString.current = "postgres://shared";
    });

    it("reuses one Prisma client within a request", () => {
        runWithRequestContext(() => {
            const firstClient = getDb();

            expect(getDb()).toBe(firstClient);
        });

        expect(clientConfigurations).toHaveLength(1);
        expect(adapterConfigurations).toEqual([{ connectionString: "postgres://shared", max: 5 }]);
    });

    it("creates a new client for the next request", () => {
        let firstClient: ReturnType<typeof getDb> | undefined;
        let secondClient: ReturnType<typeof getDb> | undefined;

        runWithRequestContext(() => {
            firstClient = getDb();
        });
        runWithRequestContext(() => {
            secondClient = getDb();
        });

        expect(secondClient).not.toBe(firstClient);
        expect(clientConfigurations).toHaveLength(2);
    });
});
