import { z } from "zod";

import { ScheduledFormSchema } from "@/app/finance/scheduled/scheduled.schema";
import {
    positiveTransactionAmountSchema,
    transactionDescriptionSchema,
} from "@/app/finance/transactions/transactions.schema";
import { TransactionInputSchema } from "@/generated/zod/schemas/variants/input/Transaction.input";

export const scheduleFieldsSchema = z.object({
    dayOfMonth: z.number().optional(),
    endType: z.enum(["none", "date", "count"]).optional(),
    endDate: z.iso.date().optional(),
    maxOccurrences: z.number().optional(),
});

export const classificationOverridesSchema = z.object({
    type: z.boolean().optional(),
    category: z.boolean().optional(),
});

const ScheduleFormSchema = z.discriminatedUnion("scheduleEnabled", [
    z.object({ scheduleEnabled: z.literal(false) }),
    z.object({
        scheduleEnabled: z.literal(true),
        schedule: ScheduledFormSchema,
    }),
]);

export const transactionFormSchema = z
    .object({
        transactions: z.array(
            TransactionInputSchema.extend({
                description: transactionDescriptionSchema,
                amount: positiveTransactionAmountSchema,
                transactedAt: z.iso.datetime(),
                classificationOverrides: classificationOverridesSchema.optional(),
            }).and(ScheduleFormSchema),
        ),
    })
    .superRefine(({ transactions }, ctx) => {
        transactions.forEach((transaction, index) => {
            if (!transaction.scheduleEnabled) {
                return;
            }

            const { schedule } = transaction;

            if (schedule.endType === "date") {
                if (schedule.endDate < transaction.transactedAt.slice(0, 10)) {
                    ctx.addIssue({
                        code: "custom",
                        message: "End date cannot be before the transaction date",
                        path: ["transactions", index, "schedule", "endDate"],
                    });
                }
            }
        });
    });

export type TransactionFormData = z.infer<typeof transactionFormSchema>;
