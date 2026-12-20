import { zodResolver } from "@hookform/resolvers/zod";
import { CaretLeftIcon, CaretRightIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useEffect, useState, type ReactNode } from "react";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";

import type { ScheduledTransactionInput } from "@/app/finance/scheduled/scheduled.schema";
import type { TransactionInputType } from "@/generated/zod/schemas/variants/input/Transaction.input";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { dateOnlyToDatabaseDate, todayDateOnly } from "@/lib/date-only";
import { useMediaQuery } from "@/lib/use-media-query";

import {
    transactionFormSchema,
    type TransactionFormData,
} from "../../../../-common/transaction-form-schema";
import { transactionQueue } from "../../../../-common/transaction-queue";
import { TransactionEditor } from "./transaction-editor";
import { TransactionOverview } from "./transaction-overview";

export const FORM_ID = "new-transaction-form";

export type NewTransactionInput = Omit<TransactionInputType, "template"> & {
    schedule?: ScheduledTransactionInput;
};

type TransactionFormEntry = TransactionFormData["transactions"][number];

const enrichDate = (dateStr: string) => dateOnlyToDatabaseDate(dateStr).toISOString();

const createBlankTransaction = (): TransactionFormEntry => ({
    description: "",
    amount: 0,
    transactedAt: enrichDate(todayDateOnly()),
    type: "expense",
    category: null,
    scheduleEnabled: false,
});

type TransactionFormProps = {
    onSubmit: (data: TransactionFormData) => void;
    onCountChange: (count: number) => void;
    isSaving: boolean;
    actions?: ReactNode;
};

function TransactionForm({ onSubmit, onCountChange, isSaving, actions }: TransactionFormProps) {
    const [queuedTransactions] = useState(transactionQueue.read);
    const isMd = useMediaQuery("md");

    const methods = useForm<TransactionFormData>({
        resolver: zodResolver(transactionFormSchema),
        defaultValues: {
            transactions: queuedTransactions.length
                ? queuedTransactions
                : [createBlankTransaction()],
        },
    });
    const { control, handleSubmit, subscribe } = methods;

    const { append, fields, remove } = useFieldArray({
        control,
        name: "transactions",
    });
    const [activeIndex, setActiveIndex] = useState(0);
    const shouldShowAddButton = fields.length === 0 || !isMd;

    useEffect(() => {
        onCountChange(fields.length);
    }, [fields.length, onCountChange]);

    useEffect(() => {
        return subscribe({
            formState: { values: true },
            callback: ({ values }) => transactionQueue.write(values.transactions),
        });
    }, [subscribe]);

    const handleAdd = () => {
        onCountChange(fields.length + 1);
        append(createBlankTransaction(), { shouldFocus: true });
        setActiveIndex(fields.length);
    };

    const handleRemove = (index: number) => {
        onCountChange(fields.length - 1);
        remove(index);
        setActiveIndex((current) => {
            const remaining = fields.length - 1;
            if (remaining === 0) {
                return 0;
            }
            if (index < current) {
                return current - 1;
            }
            return Math.min(current, remaining - 1);
        });
    };

    const setActiveTransaction = (index: number) =>
        setActiveIndex(Math.max(0, Math.min(index, fields.length - 1)));

    return (
        <FormProvider {...methods}>
            <form
                id={FORM_ID}
                onSubmit={handleSubmit(onSubmit)}
                className="flex w-full flex-col gap-4"
                aria-busy={isSaving}
            >
                <Card
                    variant="flat"
                    className="gap-px bg-border [&_fieldset_[data-slot=card]]:border-0"
                >
                    <fieldset disabled={isSaving} inert={isSaving} className="min-w-0">
                        {fields.length === 0 ? (
                            <Card
                                variant="flat"
                                className="flex flex-1 items-center p-6 lg:border-0"
                            >
                                <Empty>
                                    <EmptyHeader>
                                        <EmptyTitle>No transactions left.</EmptyTitle>
                                        <EmptyDescription>
                                            Add a transaction below to continue, or cancel to go
                                            back.
                                        </EmptyDescription>
                                    </EmptyHeader>
                                </Empty>
                            </Card>
                        ) : (
                            <div className="flex flex-col lg:flex-row lg:gap-px">
                                <Card
                                    variant="flat"
                                    className="flex min-w-0 flex-1 flex-col gap-0 py-0 lg:border-0"
                                >
                                    <CardHeader
                                        variant="flat"
                                        className="flex-wrap justify-between gap-2 p-3 sm:p-4"
                                    >
                                        <div className="flex min-w-0 items-center gap-2">
                                            <div className="flex shrink-0 items-center gap-0.5">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    aria-label="Previous transaction"
                                                    isDisabled={activeIndex === 0}
                                                    onPress={() =>
                                                        setActiveTransaction(activeIndex - 1)
                                                    }
                                                >
                                                    <CaretLeftIcon />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-sm"
                                                    aria-label="Next transaction"
                                                    isDisabled={activeIndex === fields.length - 1}
                                                    onPress={() =>
                                                        setActiveTransaction(activeIndex + 1)
                                                    }
                                                >
                                                    <CaretRightIcon />
                                                </Button>
                                            </div>
                                            <CardTitle variant="flat" className="shrink-0">
                                                Transaction {activeIndex + 1} of {fields.length}
                                            </CardTitle>
                                        </div>
                                        <div className="flex shrink-0 items-center">
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="sm"
                                                aria-label={`Delete transaction ${activeIndex + 1}`}
                                                onPress={() => handleRemove(activeIndex)}
                                            >
                                                <TrashIcon data-icon="inline-start" />
                                                Delete
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-4 sm:p-6">
                                        <TransactionEditor
                                            key={fields[activeIndex].id}
                                            index={activeIndex}
                                        />
                                    </CardContent>
                                </Card>
                                <TransactionOverview
                                    fields={fields}
                                    activeIndex={activeIndex}
                                    onSelect={setActiveTransaction}
                                    onAdd={handleAdd}
                                />
                            </div>
                        )}
                    </fieldset>
                    {isMd && (
                        <CardFooter className="justify-end gap-2 rounded-md border-0 bg-card p-4">
                            {actions}
                        </CardFooter>
                    )}
                </Card>
                {shouldShowAddButton && (
                    <Button
                        type="button"
                        variant="outline"
                        className="w-full sm:w-auto sm:self-start"
                        onPress={handleAdd}
                        isDisabled={isSaving}
                    >
                        <PlusIcon data-icon="inline-start" />
                        Add transaction
                    </Button>
                )}
            </form>
        </FormProvider>
    );
}

export { TransactionForm };
