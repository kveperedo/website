import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import type { ScheduledFormEditData } from "@/app/finance/scheduled/scheduled.schema";
import type { TransactionCategory } from "@/generated/prisma/enums";

import { createStandaloneScheduledTemplateFn } from "@/app/finance/scheduled/scheduled.functions";
import { AppContainer } from "@/components/app-container";
import { PageHeader } from "@/components/page-header";
import { BreadcrumbItem, BreadcrumbLink } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { todayDateOnly } from "@/lib/date-only";
import { useMediaQuery } from "@/lib/use-media-query";

import {
    FORM_ID,
    ScheduledTransactionForm,
} from "../-common/components/scheduled-transaction-form";

const DEFAULT_VALUES: ScheduledFormEditData = {
    description: "",
    amount: 0,
    type: "expense",
    category: null,
    startDate: todayDateOnly(),
    dayOfMonth: new Date().getDate(),
    endType: "none",
    status: "active",
};

export const Route = createFileRoute("/(authed)/_auth/finances/scheduled/new/")({
    head: () => ({
        meta: [{ title: "New Scheduled Transaction | Kevin Von Erich Peredo" }],
    }),
    component: RouteComponent,
});

function RouteComponent() {
    const router = useRouter();
    const createTemplate = useServerFn(createStandaloneScheduledTemplateFn);
    const [isSaving, setIsSaving] = useState(false);
    const isSm = useMediaQuery("sm");
    const isMd = useMediaQuery("md");

    const handleBack = () => {
        void router.navigate({ to: "/finances/scheduled" });
    };

    const actions = (
        <>
            <Button variant="secondary" className="flex-1 sm:flex-none" onPress={handleBack}>
                Cancel
            </Button>
            <Button
                className="flex-1 sm:flex-none"
                type="submit"
                form={FORM_ID}
                isDisabled={isSaving}
            >
                {isSaving && <Spinner data-icon="inline-start" />}
                Create Schedule
            </Button>
        </>
    );

    const handleSubmit = async (data: ScheduledFormEditData) => {
        setIsSaving(true);
        try {
            await createTemplate({
                data: {
                    description: data.description,
                    amount: data.amount,
                    type: data.type,
                    category: (data.type === "income"
                        ? null
                        : data.category) as TransactionCategory | null,
                    startDate: data.startDate,
                    dayOfMonth: data.dayOfMonth,
                    endDate: data.endType === "date" ? (data.endDate ?? null) : null,
                    maxOccurrences: data.endType === "count" ? (data.maxOccurrences ?? null) : null,
                    status: data.status,
                },
            });
            await router.invalidate({ sync: true });
            void router.navigate({ to: "/finances/scheduled" });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <AppContainer.Root className="flex flex-col lg:h-dvh lg:overflow-hidden">
            {isMd && (
                <AppContainer.Header>
                    <PageHeader title="New schedule">
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/">Home</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/finances">Finances</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/finances/scheduled">Scheduled</BreadcrumbLink>
                        </BreadcrumbItem>
                    </PageHeader>
                </AppContainer.Header>
            )}
            <AppContainer.Main className="min-h-0 flex-1">
                <div className="mx-auto flex h-full w-full max-w-5xl flex-1 flex-col overflow-y-auto p-4 sm:px-0">
                    <div className="m-auto w-full">
                        <Card
                            variant="flat"
                            className="flex w-full flex-col border-0 bg-transparent lg:border lg:bg-border"
                        >
                            <ScheduledTransactionForm
                                defaultValues={DEFAULT_VALUES}
                                onSubmit={handleSubmit}
                                actions={actions}
                            />
                        </Card>
                    </div>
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
