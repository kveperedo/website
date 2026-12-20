import type { ReactNode } from "react";

import { CalendarCheckIcon, SquaresFourIcon, PlusIcon, ReceiptIcon } from "@phosphor-icons/react";
import { useRouterState } from "@tanstack/react-router";

import { MobileBar } from "@/components/mobile-bar";
import { useMediaQuery } from "@/lib/use-media-query";

const ROUTE_DETAILS = {
    "/finances": { icon: SquaresFourIcon, label: "Dashboard" },
    "/finances/transactions": { icon: ReceiptIcon, label: "Transactions" },
    "/finances/scheduled": { icon: CalendarCheckIcon, label: "Scheduled" },
} as const;

type FinanceFooterRootProps = {
    cta?: ReactNode;
};

const Root = ({ cta }: FinanceFooterRootProps) => {
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const isMd = useMediaQuery("md");

    return (
        <MobileBar.Root aria-label="Finance navigation">
            {!isMd && <MobileBar.NavigationMenu />}
            {!isMd &&
                Object.entries(ROUTE_DETAILS).map(([to, route]) => {
                    const Icon = route.icon;
                    const isActive = pathname === to;

                    return (
                        <MobileBar.NavigationItem
                            key={to}
                            to={to}
                            activeOptions={{ exact: true }}
                            aria-current={isActive ? "page" : undefined}
                            aria-label={route.label}
                        >
                            <Icon className="size-5" weight={isActive ? "fill" : "regular"} />
                        </MobileBar.NavigationItem>
                    );
                })}

            {cta}
        </MobileBar.Root>
    );
};

const CreateNewButton = () => {
    const pathname = useRouterState({ select: (state) => state.location.pathname });

    return (
        <MobileBar.MainActionLinkButton
            to="/finances/transactions/new"
            search={{ returnTo: pathname }}
            aria-label="Add transaction"
        >
            <PlusIcon />
        </MobileBar.MainActionLinkButton>
    );
};

export const FinanceFooter = { Root, CreateNewButton };
