import { useRouter } from "@tanstack/react-router";

import type { TransactionCategory, TransactionType } from "@/generated/prisma/enums";

import { Route } from "..";
import { normalizeTransactionSearch } from "../../../-common/transaction-search";

export function useTransactionFilterNavigation() {
    const { year, month } = Route.useLoaderData();
    const router = useRouter();

    return (
        next: {
            type?: TransactionType;
            categories?: Array<TransactionCategory>;
        } = {},
    ) => {
        void router.navigate({
            to: "/finances/transactions",
            search: (current) => {
                const type = "type" in next ? next.type : current.type;
                const categories =
                    ("categories" in next ? next.categories : current.categories) ?? [];

                return normalizeTransactionSearch({
                    ...current,
                    year: current.year ?? year,
                    month: current.month ?? month,
                    type,
                    categories: type === "income" ? undefined : categories,
                });
            },
        });
    };
}
