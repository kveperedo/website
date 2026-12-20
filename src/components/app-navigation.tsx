import {
    IdentificationCardIcon,
    CalendarCheckIcon,
    HouseIcon,
    SquaresFourIcon,
    ListIcon,
    CheckIcon,
    XIcon,
    ReceiptIcon,
    BriefcaseIcon,
} from "@phosphor-icons/react";
import { useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { Dialog } from "react-aria-components";

import type { FileRouteTypes } from "@/routeTree.gen";

import { Button, TanstackLinkButton } from "@/components/ui/button";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const NAVIGATION_GROUPS = [
    {
        label: "Applications",
        items: [
            { to: "/applications", label: "Applications", icon: BriefcaseIcon },
            { to: "/applications/resume", label: "Resume", icon: IdentificationCardIcon },
        ],
    },
    {
        label: "Finances",
        items: [
            { to: "/finances", label: "Dashboard", icon: SquaresFourIcon },
            { to: "/finances/transactions", label: "Transactions", icon: ReceiptIcon },
            { to: "/finances/scheduled", label: "Scheduled", icon: CalendarCheckIcon },
        ],
    },
] as const;

function isSectionActive(pathname: string, to: string) {
    if (to === "/finances" || pathname === "/applications/resume") {
        return pathname === to;
    }
    return pathname === to || pathname.startsWith(`${to}/`);
}

type NavigationLinkProps = {
    to: FileRouteTypes["to"];
    label: string;
    icon: (typeof NAVIGATION_GROUPS)[number]["items"][number]["icon"];
    isActive?: boolean;
    onPress: () => void;
    className?: string;
};

const NavigationLink = ({
    to,
    label,
    icon: Icon,
    isActive = false,
    onPress,
    className,
}: NavigationLinkProps) => (
    <TooltipTrigger>
        <TanstackLinkButton
            to={to}
            variant="ghost"
            activeOptions={{ exact: true }}
            aria-label={label}
            aria-current={isActive ? "page" : undefined}
            onPress={onPress}
            className={cn(
                "h-10 w-full justify-start gap-3 text-sm text-muted-foreground group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:shrink-0 group-data-[collapsible=icon]:justify-center",
                isActive &&
                    "border-primary/20 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
                className,
            )}
        >
            <Icon weight={isActive ? "fill" : "regular"} className="size-5" />
            <span className="group-data-[collapsible=icon]:hidden">{label}</span>
        </TanstackLinkButton>
        <Tooltip placement="right">{label}</Tooltip>
    </TooltipTrigger>
);

const AppNavigationSidebar = () => {
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const { setOpenMobile } = useSidebar();

    return (
        <Sidebar collapsible="icon" className="z-40 print:hidden">
            <SidebarHeader className="h-15 shrink-0 justify-center border-b border-border">
                <NavigationLink
                    to="/"
                    label="Home"
                    icon={HouseIcon}
                    onPress={() => setOpenMobile(false)}
                    className="group-data-[collapsible=icon]:mx-auto"
                />
            </SidebarHeader>
            <SidebarContent className="py-2">
                <nav aria-label="App navigation" className="divide-y divide-sidebar-border">
                    {NAVIGATION_GROUPS.map((group) => (
                        <SidebarGroup key={group.label} className="py-3">
                            <SidebarMenu className="gap-1 group-data-[collapsible=icon]:items-center">
                                {group.items.map((item) => (
                                    <SidebarMenuItem key={item.to}>
                                        <NavigationLink
                                            {...item}
                                            isActive={isSectionActive(pathname, item.to)}
                                            onPress={() => setOpenMobile(false)}
                                        />
                                    </SidebarMenuItem>
                                ))}
                            </SidebarMenu>
                        </SidebarGroup>
                    ))}
                </nav>
            </SidebarContent>
        </Sidebar>
    );
};

type AppNavigationMenuProps = {
    className?: string;
};

const AppNavigationMenu = ({ className }: AppNavigationMenuProps) => {
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const [isOpen, setIsOpen] = useState(false);

    return (
        <PopoverTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
            <Button
                variant="ghost"
                size="icon"
                className={cn(
                    "text-muted-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
                    className,
                )}
                aria-label="Open navigation"
            >
                {isOpen ? <XIcon className="size-5" /> : <ListIcon className="size-5" />}
            </Button>
            <Popover
                placement="top start"
                offset={12}
                className={cn(
                    "max-h-[calc(100dvh-7rem-env(safe-area-inset-bottom))] max-w-[calc(100vw-1.5rem)] overflow-y-auto p-1 shadow-xl",
                    pathname.startsWith("/finances") ? "w-60" : "w-48",
                )}
            >
                <Dialog aria-label="Navigation" className="outline-none">
                    <nav aria-label="App navigation" className="flex flex-col gap-1">
                        <TanstackLinkButton
                            to="/"
                            variant="ghost"
                            onPress={() => setIsOpen(false)}
                            className="h-11 justify-start gap-3 px-3 text-xs text-body"
                        >
                            <HouseIcon className="size-5 text-muted-foreground" />
                            Home
                        </TanstackLinkButton>
                        {NAVIGATION_GROUPS.map((group) => (
                            <div
                                key={group.label}
                                role="group"
                                aria-label={group.label}
                                className="flex flex-col gap-1 before:mx-3 before:h-px before:bg-border"
                            >
                                {group.items.map(({ to, label, icon: Icon }) => {
                                    const active = isSectionActive(pathname, to);
                                    return (
                                        <TanstackLinkButton
                                            key={to}
                                            to={to}
                                            variant="ghost"
                                            activeOptions={{ exact: true }}
                                            aria-current={pathname === to ? "page" : undefined}
                                            onPress={() => setIsOpen(false)}
                                            className={cn(
                                                "h-11 justify-start gap-3 px-3 text-xs text-body",
                                                active &&
                                                    "bg-primary/15 text-primary hover:bg-primary/15 hover:text-primary",
                                            )}
                                        >
                                            <Icon
                                                className={cn(
                                                    "size-5",
                                                    !active && "text-muted-foreground",
                                                )}
                                                weight={active ? "fill" : "regular"}
                                            />
                                            {label}
                                            {active && (
                                                <CheckIcon className="ml-auto" weight="bold" />
                                            )}
                                        </TanstackLinkButton>
                                    );
                                })}
                            </div>
                        ))}
                    </nav>
                </Dialog>
            </Popover>
        </PopoverTrigger>
    );
};

export const AppNavigation = {
    Sidebar: AppNavigationSidebar,
    Menu: AppNavigationMenu,
};
