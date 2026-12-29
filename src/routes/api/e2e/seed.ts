import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import type { TransactionCategory } from "@/generated/prisma/enums";

import { setE2EClock } from "@/app/e2e/e2e-clock.service.server";
import {
    getE2ETransactionTimeoutPhase,
    rejectUnlessE2E,
    resetFinancePreferences,
    resetTestData,
    seedTestData,
    seedTrendsTestData,
} from "@/app/e2e/e2e.service.server";
import { setCategoryTrendsVisibleCategories } from "@/app/finance/preferences/preferences.service.server";
import { getRequestTime } from "@/app/infra/clock/request-clock.server";

const SeedSchema = z.discriminatedUnion("action", [
    z.object({ action: z.literal("reset") }),
    z.object({
        action: z.literal("seed"),
        scenario: z.enum(["below-pace", "no-history", "on-pace", "over-income"]).optional(),
    }),
    z.object({ action: z.literal("seed-trends") }),
    z.object({ action: z.literal("reset-preferences") }),
    z.object({ action: z.literal("set-clock"), instant: z.iso.datetime().nullable() }),
    z.object({ action: z.literal("set-category-trends"), categories: z.array(z.string()) }),
]);

/** Same operations as the `/e2e` page buttons, without loading the page. */
export const Route = createFileRoute("/api/e2e/seed")({
    server: {
        handlers: {
            POST: async ({ request }) => {
                const rejection = await rejectUnlessE2E();
                if (rejection) {
                    return rejection;
                }
                const parsed = SeedSchema.safeParse(await request.json());
                if (!parsed.success) {
                    return Response.json({ error: z.prettifyError(parsed.error) }, { status: 400 });
                }
                const input = parsed.data;
                try {
                    if (input.action === "reset") {
                        await resetTestData();
                    } else if (input.action === "seed") {
                        await seedTestData(input.scenario, await getRequestTime());
                    } else if (input.action === "seed-trends") {
                        await seedTrendsTestData(await getRequestTime());
                    } else if (input.action === "reset-preferences") {
                        await resetFinancePreferences();
                    } else if (input.action === "set-clock") {
                        await setE2EClock(input.instant);
                    } else {
                        await setCategoryTrendsVisibleCategories(
                            input.categories as Array<TransactionCategory>,
                        );
                    }
                } catch (error) {
                    const phase = getE2ETransactionTimeoutPhase(error);
                    if (!phase) {
                        throw error;
                    }
                    console.error("e2e_seed.transaction_timeout", { phase });
                    return Response.json(
                        { error: `E2E seed transaction timed out during ${phase}` },
                        { status: 500 },
                    );
                }
                return new Response(null, { status: 204 });
            },
        },
    },
});
