"use client";

import { useRouterState } from "@tanstack/react-router";
import { CalendarClockIcon, LayoutDashboardIcon, PlusIcon, ReceiptTextIcon } from "lucide-react";

import { AppContainer, type AppContainerProps } from "@/components/app-container";
import { TanstackLinkButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ROUTE_DETAILS = {
    "/finances": { icon: LayoutDashboardIcon, label: "Dashboard" },
    "/finances/transactions": { icon: ReceiptTextIcon, label: "Transactions" },
    "/finances/scheduled": { icon: CalendarClockIcon, label: "Scheduled" },
} as const;

export type FinanceContainerProps = AppContainerProps;

const FinanceContainerRoot = ({ header, footer, children, classNames }: FinanceContainerProps) => {
    return (
        <AppContainer header={header} footer={footer} classNames={classNames}>
            {children}
        </AppContainer>
    );
};

const FinanceContainerFooter = () => {
    const pathname = useRouterState({ select: (state) => state.location.pathname });

    return (
        <div className="container mx-auto flex flex-col">
            <nav aria-label="Finance navigation" className="flex h-16 items-stretch justify-center">
                {Object.entries(ROUTE_DETAILS).map(([to, route]) => {
                    const Icon = route.icon;
                    const isActive = pathname === to;

                    return (
                        <TanstackLinkButton
                            key={to}
                            to={to}
                            variant="ghost"
                            size="default"
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                                "h-full flex-1 flex-col gap-0.5 border-y-2 border-t-0 border-transparent px-0 pt-px text-muted-foreground hover:text-foreground active:not-aria-[haspopup]:translate-y-0 sm:flex-row sm:items-center sm:gap-2 sm:px-2",
                                isActive && "border-b-primary text-foreground",
                            )}
                        >
                            <Icon className="size-4" />
                            <span className="text-[9px] sm:text-sm">{route.label}</span>
                        </TanstackLinkButton>
                    );
                })}

                <div className="flex size-16 shrink-0 items-center justify-center">
                    <TanstackLinkButton
                        to="/finances/transactions/new"
                        search={{ returnTo: pathname }}
                        size="icon-lg"
                        className="size-11 sm:size-9"
                        aria-label="Add transaction"
                    >
                        <PlusIcon />
                    </TanstackLinkButton>
                </div>
            </nav>
        </div>
    );
};

export const FinanceContainer = {
    Root: FinanceContainerRoot,
    Footer: FinanceContainerFooter,
};
