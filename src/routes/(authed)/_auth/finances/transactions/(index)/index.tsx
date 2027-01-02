import { MagnifyingGlassIcon, PlusIcon } from "@phosphor-icons/react";
import { createFileRoute, useLocation, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";

import { getMonthlySummaryByMonthFn } from "@/app/finance/analytics/analytics.functions";
import { getCurrentYearMonth } from "@/app/finance/shared/local-date";
import { getTransactionsByMonthFn } from "@/app/finance/transactions/transactions.functions";
import { AppContainer } from "@/components/app-container";
import { PageHeader } from "@/components/page-header";
import { BreadcrumbItem, BreadcrumbLink } from "@/components/ui/breadcrumb";
import { Button, TanstackLinkButton } from "@/components/ui/button";
import { Card, CardGroup, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TransactionCategorySchema } from "@/generated/zod/schemas/enums/TransactionCategory.schema";
import { TransactionTypeSchema } from "@/generated/zod/schemas/enums/TransactionType.schema";
import { formatLocal } from "@/lib/date-only";
import { useMediaQuery } from "@/lib/use-media-query";
import { CategoryToggles } from "@/routes/(authed)/_auth/finances/-common/components/category-toggles";
import { SummaryCard } from "@/routes/(authed)/_auth/finances/-common/components/summary-card";
import { TransactionList } from "@/routes/(authed)/_auth/finances/-common/components/transaction-list";

import { FinanceFooter } from "../../-common/components/finance-footer";
import {
    normalizeTransactionFilters,
    normalizeTransactionSearch,
} from "../../-common/transaction-search";
import { MonthNavigation } from "./-common/components/month-navigation";
import { TransactionFilters } from "./-common/components/transaction-filters";
import { TransactionSearch } from "./-common/components/transaction-search";
import { useTransactionFilterNavigation } from "./-common/use-transaction-filter-navigation";

const searchSchema = z.object({
    year: z.coerce.number().int().min(2020).max(2100).optional(),
    month: z.coerce.number().int().min(1).max(12).optional(),
    q: z.string().optional(),
    type: TransactionTypeSchema.optional(),
    categories: z.array(TransactionCategorySchema).optional(),
});

export const Route = createFileRoute("/(authed)/_auth/finances/transactions/(index)/")({
    validateSearch: (search) => normalizeTransactionSearch(searchSchema.parse(search)),
    loaderDeps: ({ search }) => normalizeTransactionSearch(search),
    loader: async ({ deps }) => {
        const { year: currentYear, month: currentMonth } = getCurrentYearMonth();
        const year = deps.year ?? currentYear;
        const month = deps.month ?? currentMonth;
        const monthQuery = {
            year,
            month,
            ...normalizeTransactionFilters({
                q: deps.q,
                type: deps.type,
                categories: deps.categories,
            }),
        };
        const [transactions, summary] = await Promise.all([
            getTransactionsByMonthFn({ data: monthQuery }),
            getMonthlySummaryByMonthFn({ data: monthQuery }),
        ]);
        const monthLabel = formatLocal(new Date(year, month - 1, 15), "MMMM yyyy");
        return { transactions, summary, monthLabel, year, month };
    },
    head: ({ loaderData }) => {
        const { year, month } = loaderData!;

        const monthLabel = formatLocal(new Date(year, month - 1, 15), "MMMM yyyy");
        return { meta: [{ title: `${monthLabel} Transactions | Kevin Von Erich Peredo` }] };
    },
    component: RouteComponent,
});

function RouteComponent() {
    const isMd = useMediaQuery("md");
    const { transactions, summary, monthLabel, year, month } = Route.useLoaderData();
    const search = Route.useSearch();
    const router = useRouter();
    const location = useLocation();
    const selectedCategories = search.type === "income" ? [] : (search.categories ?? []);
    const navigateTransactionFilters = useTransactionFilterNavigation();
    const [isSearchOpen, setIsSearchOpen] = useState(Boolean(search.q));
    const searchButtonRef = useRef<HTMLButtonElement>(null);
    const hasIncomeCategoriesInUrl =
        search.type === "income" && new URLSearchParams(location.searchStr).has("categories");

    useEffect(() => {
        if (!hasIncomeCategoriesInUrl) {
            return;
        }
        void router.navigate({
            to: "/finances/transactions",
            search: (current) => normalizeTransactionSearch(current),
            replace: true,
        });
    }, [hasIncomeCategoriesInUrl, router]);

    const closeSearch = () => {
        setIsSearchOpen(false);
        requestAnimationFrame(() => searchButtonRef.current?.focus());
    };

    const handleClearFilters = () => {
        void router.navigate({
            to: "/finances/transactions",
            search: { year, month, q: undefined, type: undefined, categories: undefined },
        });
    };

    const transactionSearch = {
        year,
        month,
        q: search.q || undefined,
        type: search.type,
        categories: selectedCategories.length ? selectedCategories : undefined,
    };
    const hasNoTransactions = transactions.length === 0;
    const hasActiveFilters = Boolean(search.q || search.type || selectedCategories.length);
    const hasNoResults = hasNoTransactions && hasActiveFilters;

    const renderTransactionsContent = () => {
        if (hasNoResults) {
            return (
                <div className="p-4 sm:p-8">
                    <Empty>
                        <EmptyHeader>
                            <EmptyTitle>No transactions match your filters.</EmptyTitle>
                            <EmptyDescription>
                                Try a different search term or filter.
                            </EmptyDescription>
                        </EmptyHeader>
                        <Button variant="outline" size="sm" onPress={handleClearFilters}>
                            Clear filters
                        </Button>
                    </Empty>
                </div>
            );
        }
        if (hasNoTransactions) {
            return (
                <div className="p-4 sm:p-8">
                    <Empty>
                        <EmptyHeader>
                            <EmptyTitle>No transactions in {monthLabel}.</EmptyTitle>
                            <EmptyDescription>
                                Try a different month or add a transaction.
                            </EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                </div>
            );
        }
        return (
            <TransactionList
                transactions={transactions}
                label={`Transactions for ${monthLabel}`}
                transactionSearch={transactionSearch}
            />
        );
    };

    return (
        <AppContainer.Root className="flex h-dvh flex-col overflow-hidden">
            <AppContainer.Header className="shrink-0">
                <PageHeader
                    title="Transactions"
                    trailingElement={
                        <TanstackLinkButton
                            to="/finances/transactions/new"
                            search={{ returnTo: "/finances/transactions" }}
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
                    <BreadcrumbItem>
                        <BreadcrumbLink to="/finances">Finances</BreadcrumbLink>
                    </BreadcrumbItem>
                </PageHeader>
            </AppContainer.Header>
            <AppContainer.Main className="min-h-0 flex-1">
                <div className="container mx-auto flex min-h-0 flex-1 flex-col gap-4 p-4 sm:flex-row lg:px-0">
                    <h1 className="sr-only md:hidden">Transactions</h1>
                    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                        <CardGroup className="min-h-0 flex-1">
                            <Card variant="flat" className="shrink-0">
                                <div className="flex items-center justify-between gap-2 p-3">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <MonthNavigation />
                                        <CardTitle variant="flat" className="min-w-0 truncate">
                                            {monthLabel}
                                        </CardTitle>
                                    </div>
                                    {!isMd && !isSearchOpen && (
                                        <Button
                                            ref={searchButtonRef}
                                            variant="ghost"
                                            size="icon-sm"
                                            className="-mr-1"
                                            onPress={() => setIsSearchOpen(true)}
                                            aria-label="Search transactions"
                                        >
                                            <MagnifyingGlassIcon />
                                        </Button>
                                    )}
                                </div>
                                {!isMd && isSearchOpen && (
                                    <div className="border-t border-subtle p-3">
                                        <TransactionSearch
                                            autoFocus
                                            onOpenChange={setIsSearchOpen}
                                            onClose={closeSearch}
                                        />
                                    </div>
                                )}
                                <div className="border-t border-subtle p-3">
                                    <TransactionFilters />
                                </div>
                            </Card>
                            <Card variant="flat" className="min-h-0 flex-1">
                                <h2 className="sr-only">Transactions</h2>
                                <ScrollArea className="min-h-0 flex-1 overflow-x-hidden overscroll-y-contain">
                                    {renderTransactionsContent()}
                                </ScrollArea>
                            </Card>
                            <SummaryCard
                                expenses={summary.expenses}
                                income={summary.income}
                                label={monthLabel}
                                expensesDimmed={search.type === "income"}
                                incomeDimmed={search.type === "expense"}
                                className="shrink-0"
                            />
                        </CardGroup>
                    </div>
                    {isMd && (
                        <aside className="w-64 shrink-0 lg:w-72 2xl:w-80">
                            <Card
                                variant="flat"
                                className="flex max-h-full flex-col gap-4 overflow-y-auto p-4"
                            >
                                <p className="shrink-0 text-xs font-medium text-muted-foreground">
                                    Filters
                                </p>
                                <TransactionSearch />
                                {search.type !== "income" && (
                                    <CategoryToggles
                                        selectedCategories={selectedCategories}
                                        onSelectionChange={(categories) =>
                                            navigateTransactionFilters({ categories })
                                        }
                                    />
                                )}
                            </Card>
                        </aside>
                    )}
                </div>
            </AppContainer.Main>
            {!isMd && <FinanceFooter.Root cta={<FinanceFooter.CreateNewButton />} />}
        </AppContainer.Root>
    );
}
