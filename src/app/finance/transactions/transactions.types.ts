import type { TransactionCategory, TransactionType } from "@/generated/prisma/enums";

/** Transaction details used to suggest a type and category. */
export type TransactionToClassify = {
    description: string;
    amount: number | null;
    transactedAt: string;
};

export type TransactionClassification = {
    type: TransactionType;
    category: TransactionCategory | null;
};
