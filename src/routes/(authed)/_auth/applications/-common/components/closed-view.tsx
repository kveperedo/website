"use client";

import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

import type { JobApplication } from "@/generated/prisma/client";
import type { ApplicationStatus } from "@/generated/prisma/enums";

import { Card, CardGroup } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { GridList, GridListItem } from "@/components/ui/grid-list";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

import { CLOSED_APPLICATION_STATUSES, type ClosedFilter, type ClosedSort } from "../constants";
import { matchesApplicationQuery } from "../matches-query";
import { ClosedRow } from "./closed-row";
import { ClosedTabs } from "./closed-tabs";
import { ClosedToolbar } from "./closed-toolbar";

type ClosedViewProps = {
    applications: Array<JobApplication>;
    highlightedId: string | null;
    onStatusChange: (id: string, status: ApplicationStatus) => void;
};

export const ClosedView = ({ applications, highlightedId, onStatusChange }: ClosedViewProps) => {
    const router = useRouter();
    const [filter, setFilter] = useState<ClosedFilter>("all");
    const [query, setQuery] = useState("");
    const [sort, setSort] = useState<ClosedSort>("applied-date");

    const closedApplications = applications.filter((application) =>
        CLOSED_APPLICATION_STATUSES.includes(application.status),
    );

    const normalizedQuery = query.trim().toLowerCase();
    const isFiltering = normalizedQuery.length > 0;

    const filteredApplications = closedApplications
        .filter((application) => filter === "all" || application.status === filter)
        .filter((application) =>
            isFiltering ? matchesApplicationQuery(application, normalizedQuery) : true,
        )
        .sort((first, second) => {
            if (sort === "company") {
                const companyDifference = first.company.localeCompare(second.company);

                if (companyDifference !== 0) {
                    return companyDifference;
                }

                return first.position.localeCompare(second.position);
            }

            const appliedAtDifference =
                (second.appliedAt?.getTime() ?? 0) - (first.appliedAt?.getTime() ?? 0);

            if (appliedAtDifference !== 0) {
                return appliedAtDifference;
            }

            return second.updatedAt.getTime() - first.updatedAt.getTime();
        });

    const closedTotal = closedApplications.length;

    return (
        <CardGroup className="min-h-0 flex-1">
            <Card
                variant="flat"
                className="shrink-0 gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between"
            >
                <ClosedTabs filter={filter} onFilterChange={setFilter} />
                <ClosedToolbar
                    query={query}
                    onQueryChange={setQuery}
                    sort={sort}
                    onSortChange={setSort}
                />
            </Card>
            <Card variant="flat" className="min-h-0 flex-1">
                {filteredApplications.length === 0 ? (
                    <div className="flex min-h-0 flex-1 items-center justify-center p-8">
                        {closedTotal === 0 ? (
                            <Empty>
                                <EmptyHeader>
                                    <EmptyTitle>No closed applications yet</EmptyTitle>
                                    <EmptyDescription>
                                        Applications in Offer, Rejected, or Withdrawn will show up
                                        here.
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        ) : (
                            <p className="py-2 text-center text-xs text-muted-foreground">
                                {isFiltering ? "No matches" : "No closed applications"}
                            </p>
                        )}
                    </div>
                ) : (
                    <ScrollArea className="min-h-0 flex-1 overflow-x-hidden">
                        <GridList
                            items={filteredApplications}
                            dependencies={[highlightedId]}
                            aria-label="Closed applications"
                            className="flex min-h-0 flex-col gap-0 divide-y divide-subtle"
                        >
                            {(application) => (
                                <GridListItem
                                    id={application.id}
                                    data-application-id={application.id}
                                    data-status={application.status}
                                    textValue={`${application.company}, ${application.position}`}
                                    onAction={() =>
                                        router.navigate({
                                            to: "/applications/$id",
                                            params: { id: application.id },
                                        })
                                    }
                                    className={cn(
                                        "relative cursor-pointer p-3 hover:bg-muted/50 focus-visible:bg-muted/50 sm:px-4",
                                        application.id === highlightedId && "bg-primary/10",
                                    )}
                                >
                                    <ClosedRow
                                        application={application}
                                        highlighted={application.id === highlightedId}
                                        onStatusChange={onStatusChange}
                                    />
                                </GridListItem>
                            )}
                        </GridList>
                    </ScrollArea>
                )}
            </Card>
        </CardGroup>
    );
};
