import {
    IdentificationCardIcon,
    CalendarCheckIcon,
    HouseIcon,
    SquaresFourIcon,
    ListIcon,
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
    SidebarGroupLabel,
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
                "w-full justify-start group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:shrink-0 group-data-[collapsible=icon]:justify-center",
                isActive && "bg-accent text-accent-foreground",
                className,
            )}
        >
            <Icon className="size-5" />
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
            <SidebarHeader className="h-15 shrink-0 justify-center border-b border-border p-0">
                <NavigationLink
                    to="/"
                    label="Home"
                    icon={HouseIcon}
                    onPress={() => setOpenMobile(false)}
                    className="group-data-[collapsible=icon]:mx-auto"
                />
            </SidebarHeader>
            <SidebarContent>
                {NAVIGATION_GROUPS.map((group) => (
                    <SidebarGroup key={group.label}>
                        <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                        <SidebarMenu>
                            {group.items.map((item) => (
                                <SidebarMenuItem key={item.to}>
                                    <NavigationLink
                                        {...item}
                                        isActive={pathname === item.to}
                                        onPress={() => setOpenMobile(false)}
                                    />
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroup>
                ))}
            </SidebarContent>
        </Sidebar>
    );
};

const AppNavigationMenu = () => {
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const [isOpen, setIsOpen] = useState(false);

    return (
        <PopoverTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
            <Button variant="ghost" size="icon" className="size-12" aria-label="Open navigation">
                <ListIcon />
            </Button>
            <Popover
                placement="top start"
                offset={8}
                className="max-h-[calc(100dvh-2rem)] w-56 overflow-y-auto"
            >
                <Dialog aria-label="Navigation" className="outline-none">
                    <nav aria-label="App navigation" className="flex flex-col gap-2">
                        <TanstackLinkButton
                            to="/"
                            variant="ghost"
                            onPress={() => setIsOpen(false)}
                            className="justify-start"
                        >
                            <HouseIcon />
                            Home
                        </TanstackLinkButton>
                        {NAVIGATION_GROUPS.map((group) => (
                            <div key={group.label} className="flex flex-col">
                                <span className="px-2 py-1 text-xs text-muted-foreground">
                                    {group.label}
                                </span>
                                {group.items.map(({ to, label, icon: Icon }) => (
                                    <TanstackLinkButton
                                        key={to}
                                        to={to}
                                        variant="ghost"
                                        activeOptions={{ exact: true }}
                                        aria-current={pathname === to ? "page" : undefined}
                                        onPress={() => setIsOpen(false)}
                                        className={cn(
                                            "justify-start",
                                            pathname === to && "bg-accent text-accent-foreground",
                                        )}
                                    >
                                        <Icon />
                                        {label}
                                    </TanstackLinkButton>
                                ))}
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
