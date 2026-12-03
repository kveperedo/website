import { BriefcaseIcon, FileTextIcon, PlusIcon } from "@phosphor-icons/react";
import { createFileRoute, useRouter, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { startTransition, useEffect, useOptimistic, useState } from "react";
import { z } from "zod";

import type { ApplicationStatus } from "@/generated/prisma/enums";

import {
    changeApplicationStatusFn,
    getApplicationsFn,
} from "@/app/applications/applications.functions";
import { AppContainer } from "@/components/app-container";
import { MobileBar } from "@/components/mobile-bar";
import { PageHeader } from "@/components/page-header";
import { BreadcrumbItem, BreadcrumbLink } from "@/components/ui/breadcrumb";
import { Button, TanstackLinkButton } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dateOnlyToDatabaseDate, todayDateOnly } from "@/lib/date-only";
import { useMediaQuery } from "@/lib/use-media-query";

import { ActiveView } from "../-common/components/active-view";
import { ClosedView } from "../-common/components/closed-view";
import {
    CreateApplicationDialog,
    CreateApplicationPanel,
} from "../-common/components/create-application";

const searchSchema = z.object({
    view: z.enum(["active", "closed"]).optional(),
});

export const Route = createFileRoute("/(authed)/_auth/applications/(index)/")({
    validateSearch: searchSchema,
    head: () => ({ meta: [{ title: "Applications | Kevin Von Erich Peredo" }] }),
    loader: async () => {
        const applications = await getApplicationsFn();

        return { applications };
    },
    component: RouteComponent,
});

function RouteComponent() {
    const { applications } = Route.useLoaderData();
    const { view } = Route.useSearch();
    const router = useRouter();
    const isMd = useMediaQuery("md");
    const isXl = useMediaQuery("xl");
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const changeStatus = useServerFn(changeApplicationStatusFn);
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const [optimisticApplications, addOptimisticStatus] = useOptimistic(
        applications,
        (current, update: { id: string; status: ApplicationStatus }) =>
            current.map((application) => {
                if (application.id !== update.id) {
                    return application;
                }

                if (update.status === "saved") {
                    return {
                        ...application,
                        status: update.status,
                        appliedAt: null,
                        updatedAt: new Date(),
                    };
                }

                return {
                    ...application,
                    status: update.status,
                    appliedAt: application.appliedAt ?? dateOnlyToDatabaseDate(todayDateOnly()),
                    updatedAt: new Date(),
                };
            }),
    );

    useEffect(() => {
        if (!highlightedId) {
            return;
        }

        const timeout = setTimeout(() => {
            setHighlightedId(null);
        }, 2000);

        return () => clearTimeout(timeout);
    }, [highlightedId]);

    const handleStatusChange = (id: string, next: ApplicationStatus) => {
        setHighlightedId(id);

        startTransition(async () => {
            addOptimisticStatus({ id, status: next });

            try {
                await changeStatus({ data: { id, status: next } });
                await router.invalidate({ sync: true });
            } catch {
                // The optimistic update is discarded when the transition settles.
            }
        });
    };

    const current: "active" | "closed" = view === "closed" ? "closed" : "active";

    return (
        <AppContainer.Root className="flex flex-col lg:h-dvh lg:overflow-hidden">
            {isMd && (
                <AppContainer.Header>
                    <PageHeader
                        title="Applications"
                        trailingElement={
                            <div className="flex items-center gap-2">
                                <TanstackLinkButton
                                    to="/applications/resume"
                                    variant="outline"
                                    size="sm"
                                >
                                    <FileTextIcon data-icon="inline-start" />
                                    My resume
                                </TanstackLinkButton>
                                {!isXl && (
                                    <CreateApplicationDialog
                                        trigger={
                                            <Button size="sm">
                                                <PlusIcon className="size-3.5" />
                                                New application
                                            </Button>
                                        }
                                    />
                                )}
                            </div>
                        }
                    >
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/">Home</BreadcrumbLink>
                        </BreadcrumbItem>
                    </PageHeader>
                </AppContainer.Header>
            )}
            {!isMd && (
                <MobileBar.Root aria-label="Applications navigation">
                    <MobileBar.NavigationMenu />
                    <MobileBar.NavigationItem
                        to="/applications"
                        aria-label="Applications"
                        aria-current={pathname === "/applications" ? "page" : undefined}
                    >
                        <BriefcaseIcon className="size-4" />
                    </MobileBar.NavigationItem>
                    <MobileBar.NavigationItem
                        to="/applications/resume"
                        aria-label="Resume"
                        aria-current={pathname === "/applications/resume" ? "page" : undefined}
                    >
                        <FileTextIcon className="size-4" />
                    </MobileBar.NavigationItem>
                    <MobileBar.MainAction>
                        <CreateApplicationDialog
                            trigger={
                                <Button
                                    variant="secondary"
                                    size="icon"
                                    className="size-12"
                                    aria-label="New application"
                                >
                                    <PlusIcon />
                                </Button>
                            }
                        />
                    </MobileBar.MainAction>
                </MobileBar.Root>
            )}
            <AppContainer.Main className="min-h-0 flex-1">
                <div className="flex min-h-0 flex-1 p-4">
                    <div className="container mx-auto flex min-h-0 flex-1 flex-col gap-4">
                        {!isMd && <h1 className="sr-only">Applications</h1>}
                        <Tabs
                            selectedKey={current}
                            onSelectionChange={(key) => {
                                if (key === "closed") {
                                    void router.navigate({
                                        to: "/applications",
                                        search: { view: "closed" },
                                    });
                                } else if (key === "active") {
                                    void router.navigate({ to: "/applications" });
                                }
                            }}
                            className="flex min-h-0 flex-1 flex-col gap-4"
                        >
                            <div className="flex items-center border-b border-subtle">
                                <TabsList
                                    variant="line"
                                    aria-label="Applications views"
                                    className="flex-1 justify-start gap-6"
                                >
                                    <TabsTrigger
                                        id="active"
                                        className="flex-none px-1 text-sm after:bg-primary"
                                    >
                                        Active
                                    </TabsTrigger>
                                    <TabsTrigger
                                        id="closed"
                                        className="flex-none px-1 text-sm after:bg-primary"
                                    >
                                        Closed
                                    </TabsTrigger>
                                </TabsList>
                            </div>
                            <TabsContent
                                id="active"
                                className="flex min-h-0 flex-1 flex-col gap-4 xl:flex-row"
                            >
                                <div className="flex min-h-0 flex-1 flex-col">
                                    <ActiveView
                                        applications={optimisticApplications}
                                        highlightedId={highlightedId}
                                        onStatusChange={handleStatusChange}
                                    />
                                </div>
                                <CreateApplicationPanel />
                            </TabsContent>
                            <TabsContent
                                id="closed"
                                className="flex min-h-0 flex-1 flex-col gap-4 xl:flex-row"
                            >
                                <div className="flex min-h-0 flex-1 flex-col">
                                    <ClosedView
                                        applications={optimisticApplications}
                                        highlightedId={highlightedId}
                                        onStatusChange={handleStatusChange}
                                    />
                                </div>
                                <CreateApplicationPanel />
                            </TabsContent>
                        </Tabs>
                    </div>
                </div>
            </AppContainer.Main>
        </AppContainer.Root>
    );
}
