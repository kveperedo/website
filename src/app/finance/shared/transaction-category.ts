import type { TransactionCategory, TransactionType } from "@/generated/prisma/enums";

type CategorizedTransaction = {
    type: TransactionType;
    category?: TransactionCategory | null;
};

export const normalizeTransactionCategory = ({
    type,
    category,
}: CategorizedTransaction): TransactionCategory | null => {
    return type === "income" ? null : (category ?? null);
};
