import { z } from "zod";

import { TransactionCategory, TransactionType } from "@/generated/prisma/enums";

import { classificationOverridesSchema, scheduleFieldsSchema } from "./transaction-form-schema";

const STORAGE_KEY = "finance.transaction-drafts.v2";

const QueuedTransactionSchema = z.object({
    description: z.string(),
    amount: z.number(),
    transactedAt: z.string(),
    type: z.enum(TransactionType),
    category: z.enum(TransactionCategory).nullable(),
    scheduleEnabled: z.boolean(),
    schedule: scheduleFieldsSchema.optional(),
    classificationOverrides: classificationOverridesSchema.optional(),
});

const QueuedTransactionsSchema = z.array(QueuedTransactionSchema);

type QueuedTransaction = z.infer<typeof QueuedTransactionSchema>;

const readQueuedTransactions = (): Array<QueuedTransaction> => {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return [];
        }
        const parsed = QueuedTransactionsSchema.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : [];
    } catch {
        return [];
    }
};

const writeQueuedTransactions = (transactions: unknown): void => {
    const parsed = QueuedTransactionsSchema.safeParse(transactions);
    if (!parsed.success) {
        return;
    }
    try {
        if (parsed.data.length === 0) {
            window.localStorage.removeItem(STORAGE_KEY);
        } else {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed.data));
        }
    } catch {}
};

export const transactionQueue = {
    read: readQueuedTransactions,
    write: writeQueuedTransactions,
    clear: () => writeQueuedTransactions([]),
};
