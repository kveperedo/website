import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import type { FileRouteTypes } from "@/routeTree.gen";

import { createTransactionsFn } from "@/app/finance/transactions/transactions.functions";
import { AppContainer } from "@/components/app-container";
import { PageHeader } from "@/components/page-header";
import { BreadcrumbItem, BreadcrumbLink } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useMediaQuery } from "@/lib/use-media-query";

import type { TransactionFormData } from "../../-common/transaction-form-schema";

import { transactionQueue } from "../../-common/transaction-queue";
import {
    FORM_ID,
    TransactionForm,
    type NewTransactionInput,
} from "./-common/components/transaction-form";
import { useIsHydrated } from "./-common/use-is-hydrated";

type AppRoutePath = FileRouteTypes["to"];

const META: Array<React.JSX.IntrinsicElements["meta"]> = [
    { title: "Finances | Kevin Von Erich Peredo" },
];

export const Route = createFileRoute("/(authed)/_auth/finances/transactions/new/")({
    head: () => ({ meta: META }),
    validateSearch: z.object({
        returnTo: z.string().optional() as z.ZodType<AppRoutePath | undefined>,
    }),
    component: RouteComponent,
});

function RouteComponent() {
    const router = useRouter();
    const { returnTo } = Route.useSearch();

    const createTransactions = useServerFn(createTransactionsFn);

    const [isSaving, setIsSaving] = useState(false);
    const [transactionCount, setTransactionCount] = useState(1);
    const isSm = useMediaQuery("sm");
    const isMd = useMediaQuery("md");
    const isHydrated = useIsHydrated();

    const handleSubmit = async (data: TransactionFormData) => {
        setIsSaving(true);
        try {
            await createTransactions({
                data: data.transactions.map((transaction) => {
                    const transactionInput: NewTransactionInput = {
                        description: transaction.description,
                        amount: transaction.amount,
                        type: transaction.type,
                        category: transaction.type === "income" ? null : transaction.category,
                        transactedAt: new Date(transaction.transactedAt),
                    };

                    if (transaction.scheduleEnabled) {
                        const { schedule } = transaction;

                        transactionInput.schedule = {
                            dayOfMonth: schedule.dayOfMonth!,
                            endDate:
                                schedule.endType === "date" ? (schedule.endDate ?? null) : null,
                            maxOccurrences:
                                schedule.endType === "count"
                                    ? (schedule.maxOccurrences ?? null)
                                    : null,
                        };
                    }

                    return transactionInput;
                }),
            });
            await router.invalidate({ sync: true });
            await router.navigate({ to: returnTo ?? "/finances" });
            transactionQueue.clear();
        } catch {
            toast.error("Could not save the transactions. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleBack = () => {
        void router.navigate({ to: returnTo ?? "/finances" });
    };

    const actions = (
        <>
            <Button
                variant="secondary"
                className="flex-1 sm:flex-none"
                onPress={handleBack}
                isDisabled={isSaving}
            >
                Cancel
            </Button>
            <Button
                className="flex-1 sm:flex-none"
                type="submit"
                form={FORM_ID}
                isDisabled={isSaving || transactionCount === 0}
            >
                {isSaving && <Spinner data-icon="inline-start" />}
                Save {transactionCount > 1 ? "Transactions" : "Transaction"}
            </Button>
        </>
    );

    return (
        <AppContainer.Root className="flex flex-col lg:h-dvh lg:overflow-hidden">
            {isMd && (
                <AppContainer.Header>
                    <PageHeader title="New transaction">
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/">Home</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/finances">Finances</BreadcrumbLink>
                        </BreadcrumbItem>
                    </PageHeader>
                </AppContainer.Header>
            )}
            <AppContainer.Main className="min-h-0 flex-1">
                <div className="mx-auto flex h-full w-full max-w-5xl flex-1 flex-col items-center justify-center gap-4 p-4 sm:px-0">
                    {isHydrated && (
                        <TransactionForm
                            onSubmit={handleSubmit}
                            onCountChange={setTransactionCount}
                            isSaving={isSaving}
                            actions={actions}
                        />
                    )}
                </div>
            </AppContainer.Main>
            {!isSm && (
                <AppContainer.Footer>
                    <div className="container mx-auto flex items-center justify-end gap-2 p-3">
                        {actions}
                    </div>
                </AppContainer.Footer>
            )}
        </AppContainer.Root>
    );
}
