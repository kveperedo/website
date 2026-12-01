import { z } from "zod";

import { ScheduledTransactionInputSchema } from "@/app/finance/scheduled/scheduled.schema";
import { TransactionInputSchema } from "@/generated/zod/schemas/variants/input/Transaction.input";

export const MAX_TRANSACTION_AMOUNT = 10_000_000;
export const MAX_DESCRIPTION_LENGTH = 280;

export const transactionDescriptionSchema = TransactionInputSchema.shape.description
    .trim()
    .min(1, "Description is required")
    .max(
        MAX_DESCRIPTION_LENGTH,
        `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer`,
    );

export const positiveTransactionAmountSchema = TransactionInputSchema.shape.amount
    .positive("Amount must be greater than 0")
    .max(MAX_TRANSACTION_AMOUNT, "Amount is too large");

export const CreateTransactionsInputSchema = z.array(
    TransactionInputSchema.omit({
        template: true,
        templateId: true,
    })
        .extend({
            schedule: ScheduledTransactionInputSchema.optional(),
        })
        .superRefine((transaction, ctx) => {
            if (
                transaction.schedule?.endDate &&
                transaction.schedule.endDate < transaction.transactedAt.toISOString().slice(0, 10)
            ) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: "End date cannot be before the transaction date",
                    path: ["schedule", "endDate"],
                });
            }
        }),
);
