import type { TransactionCategory, TransactionType } from "@/generated/prisma/enums";

export type TransactionSearch = {
    year?: number;
    month?: number;
    q?: string;
    type?: TransactionType;
    categories?: Array<TransactionCategory>;
};

type TransactionFilters = Pick<TransactionSearch, "q" | "type" | "categories">;

export const normalizeTransactionFilters = ({
    q,
    type,
    categories,
}: TransactionFilters): TransactionFilters => ({
    ...(q ? { q } : {}),
    ...(type ? { type } : {}),
    ...(type !== "income" && categories?.length ? { categories } : {}),
});

export const normalizeTransactionSearch = (search: TransactionSearch): TransactionSearch => ({
    ...(search.year !== undefined ? { year: search.year } : {}),
    ...(search.month !== undefined ? { month: search.month } : {}),
    ...normalizeTransactionFilters(search),
});
