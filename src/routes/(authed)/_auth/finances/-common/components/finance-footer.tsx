import type { ReactNode } from "react";

import { CalendarCheckIcon, SquaresFourIcon, PlusIcon, ReceiptIcon } from "@phosphor-icons/react";
import { useRouterState } from "@tanstack/react-router";

import { MobileBar } from "@/components/mobile-bar";
import { TanstackLinkButton } from "@/components/ui/button";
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
        <MobileBar.Root
            aria-label="Finance navigation"
            className="md:w-80"
            navClassName="mx-auto w-60 md:w-auto md:justify-end"
        >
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
                            <Icon className="size-4" />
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
        <MobileBar.MainAction>
            <TanstackLinkButton
                to="/finances/transactions/new"
                search={{ returnTo: pathname }}
                variant="secondary"
                size="icon-lg"
                className="size-12 md:size-9"
                aria-label="Add transaction"
            >
                <PlusIcon />
            </TanstackLinkButton>
        </MobileBar.MainAction>
    );
};

export const FinanceFooter = { Root, CreateNewButton };
