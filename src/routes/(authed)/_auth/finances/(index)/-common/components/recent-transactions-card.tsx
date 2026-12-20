import { ArrowUpRightIcon } from "@phosphor-icons/react";

import { TanstackLinkButton } from "@/components/ui/button";
import { CardGroup, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { ScrollArea } from "@/components/ui/scroll-area";

import { Route } from "../..";
import { TransactionList } from "../../../-common/components/transaction-list";

export const RecentTransactionsCard = () => {
    const { transactions } = Route.useLoaderData();
    const isTransactionListEmpty = transactions.length === 0;

    return (
        <CardGroup
            data-testid="recent-transactions-card"
            className="flex-1 text-xs/relaxed xl:min-h-0"
        >
            <CardHeader variant="flat" className="justify-between">
                <CardTitle variant="flat">Recent transactions</CardTitle>
                <TanstackLinkButton
                    to="/finances/transactions"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="View all transactions"
                >
                    <ArrowUpRightIcon />
                </TanstackLinkButton>
            </CardHeader>
            <ScrollArea className="min-h-0 flex-1 overflow-visible rounded-md bg-card xl:overflow-y-auto">
                {isTransactionListEmpty ? (
                    <div className="flex min-h-full p-3">
                        <Empty>
                            <EmptyHeader>
                                <EmptyTitle>No transactions this month.</EmptyTitle>
                                <EmptyDescription>
                                    Track your spending by adding a transaction.
                                </EmptyDescription>
                            </EmptyHeader>
                        </Empty>
                    </div>
                ) : (
                    <TransactionList transactions={transactions} label="Recent transactions" />
                )}
            </ScrollArea>
        </CardGroup>
    );
};
