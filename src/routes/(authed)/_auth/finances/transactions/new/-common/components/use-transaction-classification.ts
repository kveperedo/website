import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { useDebouncedCallback } from "use-debounce";

import { classifyTransactionsFn } from "@/app/finance/transactions/transactions.functions";
import { todayDateOnly } from "@/lib/date-only";

import type { TransactionFormData } from "../../../../-common/transaction-form-schema";

const CLASSIFICATION_DEBOUNCE_MS = 600;

export function useTransactionClassification(index: number) {
    const { control, getValues, setValue } = useFormContext<TransactionFormData>();

    const classifyTransactions = useServerFn(classifyTransactionsFn);
    const {
        mutateAsync: classify,
        reset: resetClassification,
        isPending,
        variables,
    } = useMutation({ mutationFn: classifyTransactions });

    const description = useWatch({ control, name: `transactions.${index}.description` });

    const descriptionRevision = useRef(0);

    useEffect(() => {
        return () => {
            // Prevent an in-flight result from updating another card after unmount.
            descriptionRevision.current += 1;
        };
    }, []);

    const classifyDescription = useDebouncedCallback(
        async (trimmedDescription: string, revision: number) => {
            try {
                const [classification] = await classify({
                    data: {
                        items: [
                            {
                                description: trimmedDescription,
                                amount: getValues(`transactions.${index}.amount`) || null,
                                transactedAt: todayDateOnly(),
                            },
                        ],
                    },
                });
                const isStale =
                    revision !== descriptionRevision.current ||
                    getValues(`transactions.${index}.description`).trim() !== trimmedDescription;

                if (!classification || isStale) {
                    return;
                }
                const overrides = getValues(`transactions.${index}.classificationOverrides`);

                if (!overrides?.type) {
                    setValue(`transactions.${index}.type`, classification.type);
                }
                if (!overrides?.category) {
                    setValue(`transactions.${index}.category`, classification.category);
                }
            } catch {
                // Classification is optional; the form remains usable.
            }
        },
        CLASSIFICATION_DEBOUNCE_MS,
    );

    const handleDescriptionChange = (value: string) => {
        descriptionRevision.current += 1;
        classifyDescription.cancel();
        const trimmedDescription = value.trim();
        resetClassification();
        if (trimmedDescription) {
            void classifyDescription(trimmedDescription, descriptionRevision.current);
        }
    };

    const markFieldManuallyChanged = (field: "type" | "category") => {
        setValue(`transactions.${index}.classificationOverrides.${field}`, true);
    };

    const matchesDescription = variables?.data.items[0]?.description === description.trim();

    return {
        handleDescriptionChange,
        markFieldManuallyChanged,
        isClassifying: matchesDescription && isPending,
    };
}
