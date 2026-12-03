import { PlusIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";

import { getFinanceDashboardFn } from "@/app/finance/analytics/analytics.functions";
import { getFinancePreferencesFn } from "@/app/finance/preferences/preferences.functions";
import {
    getScheduledTransactionNoticesFn,
    getScheduledExpensesForCurrentMonthFn,
    getUpcomingScheduledTransactionTemplatesFn,
} from "@/app/finance/scheduled/scheduled.functions";
import { getRecentTransactionsFn } from "@/app/finance/transactions/transactions.functions";
import { AppContainer } from "@/components/app-container";
import { PageHeader } from "@/components/page-header";
import { BreadcrumbItem, BreadcrumbLink } from "@/components/ui/breadcrumb";
import { TanstackLinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMediaQuery } from "@/lib/use-media-query";

import { FinanceFooter } from "../-common/components/finance-footer";
import { CategoryTrendsCard } from "./-common/components/category-trends-card";
import { MonthlyNetCard } from "./-common/components/monthly-net-card";
import { RecentTransactionsCard } from "./-common/components/recent-transactions-card";
import { ScheduledTransactionNotice } from "./-common/components/scheduled-transaction-notice";
import { SummaryNetCard } from "./-common/components/summary-net-card";
import { UpcomingTransactionsCard } from "./-common/components/upcoming-transactions-card";

const META: Array<React.JSX.IntrinsicElements["meta"]> = [
    { title: "Finances | Kevin Von Erich Peredo" },
];

export const Route = createFileRoute("/(authed)/_auth/finances/(index)/")({
    head: () => ({ meta: META }),
    loader: async () => {
        const [
            financeDashboard,
            transactions,
            upcomingTransactions,
            financePreferences,
            scheduledProjection,
            pendingScheduledTransactions,
        ] = await Promise.all([
            getFinanceDashboardFn(),
            getRecentTransactionsFn(),
            getUpcomingScheduledTransactionTemplatesFn(),
            getFinancePreferencesFn(),
            getScheduledExpensesForCurrentMonthFn(),
            getScheduledTransactionNoticesFn(),
        ]);
        const monthLabel = financeDashboard.history.current.label;
        return {
            transactions,
            financeDashboard,
            upcomingTransactions,
            categoryTrendsVisibleCategories: financePreferences.categoryTrendsVisibleCategories,
            scheduledProjection,
            hideSummaryCardAmounts: financePreferences.hideSummaryCardAmounts,
            pendingScheduledTransactions,
            monthLabel,
        };
    },
    component: RouteComponent,
});

function RouteComponent() {
    const { monthLabel } = Route.useLoaderData();
    const isMd = useMediaQuery("md");

    return (
        <AppContainer.Root>
            {isMd && (
                <AppContainer.Header>
                    <PageHeader
                        title="Finances"
                        trailingElement={
                            <TanstackLinkButton
                                to="/finances/transactions/new"
                                search={{ returnTo: "/finances" }}
                                size="sm"
                            >
                                <PlusIcon />
                                New transaction
                            </TanstackLinkButton>
                        }
                    >
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/">Home</BreadcrumbLink>
                        </BreadcrumbItem>
                    </PageHeader>
                </AppContainer.Header>
            )}
            <AppContainer.Main>
                <div className="p-4">
                    <div className="container mx-auto flex flex-col gap-4">
                        {!isMd && <h1 className="sr-only">Finances</h1>}
                        <h2 className="sr-only">{monthLabel}</h2>
                        <ScheduledTransactionNotice />
                        <Card
                            variant="flat"
                            className="flex flex-col gap-4 border-0 bg-transparent lg:h-96 lg:flex-row lg:gap-px lg:border lg:bg-border"
                        >
                            <SummaryNetCard />
                            <RecentTransactionsCard />
                            <UpcomingTransactionsCard />
                        </Card>
                        <Card
                            variant="flat"
                            className="flex flex-col gap-4 border-0 bg-transparent lg:flex-row lg:gap-px lg:border lg:bg-border"
                        >
                            <MonthlyNetCard />
                            <CategoryTrendsCard />
                        </Card>
                    </div>
                </div>
            </AppContainer.Main>
            {!isMd && <FinanceFooter.Root cta={<FinanceFooter.CreateNewButton />} />}
        </AppContainer.Root>
    );
}
