"use client";

import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

import type { JobApplication } from "@/generated/prisma/client";
import type { ApplicationStatus } from "@/generated/prisma/enums";

import { Card, CardGroup, CardHeader } from "@/components/ui/card";
import { GridList, GridListItem } from "@/components/ui/grid-list";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

import { APPLICATION_STATUS_DOT_STYLES, APPLICATION_STATUS_LABELS } from "../constants";
import { matchesApplicationQuery } from "../matches-query";
import { ApplicationBoardCard } from "./application-board-card";

type ApplicationBoardColumnProps = {
    status: ApplicationStatus;
    applications: Array<JobApplication>;
    highlightedId: string | null;
    onStatusChange: (id: string, status: ApplicationStatus) => void;
};

export const ApplicationBoardColumn = ({
    status,
    applications,
    highlightedId,
    onStatusChange,
}: ApplicationBoardColumnProps) => {
    const router = useRouter();
    const [query, setQuery] = useState("");
    const normalizedQuery = query.trim().toLowerCase();
    const isFiltering = normalizedQuery.length > 0;

    const filteredApplications = isFiltering
        ? applications.filter((application) =>
              matchesApplicationQuery(application, normalizedQuery),
          )
        : applications;

    const label = APPLICATION_STATUS_LABELS[status];

    return (
        <CardGroup
            className={cn("min-h-0", status === "saved" ? "lg:flex-[2]" : "flex-1 lg:flex-[3]")}
        >
            <CardHeader variant="flat" className="shrink-0 gap-3 p-3 sm:p-4">
                <h2 className="flex shrink-0 items-center gap-2 text-sm font-medium">
                    <span
                        aria-hidden
                        className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            APPLICATION_STATUS_DOT_STYLES[status],
                        )}
                    />
                    {label}
                    <span className="rounded-xs bg-muted px-1.5 font-mono text-xs text-muted-foreground">
                        {filteredApplications.length}
                    </span>
                </h2>

                <InputGroup className="ml-auto max-w-44 min-w-0">
                    <InputGroupAddon>
                        <MagnifyingGlassIcon />
                    </InputGroupAddon>
                    <InputGroupInput
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search"
                        aria-label={`Search ${label} applications`}
                    />
                    {query && (
                        <InputGroupAddon align="inline-end">
                            <InputGroupButton
                                size="icon-xs"
                                onPress={() => setQuery("")}
                                aria-label="Clear search"
                            >
                                <XIcon className="size-3.5" />
                            </InputGroupButton>
                        </InputGroupAddon>
                    )}
                </InputGroup>
            </CardHeader>
            <Card variant="flat" className="min-h-0 flex-1">
                {filteredApplications.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center">
                        <p className="py-8 text-center text-xs text-muted-foreground">
                            {isFiltering ? "No matches" : "No applications"}
                        </p>
                    </div>
                ) : (
                    <ScrollArea className="min-h-0 overflow-visible lg:flex-1 lg:overflow-y-auto">
                        <GridList
                            items={filteredApplications}
                            dependencies={[highlightedId]}
                            aria-label={`${label} applications`}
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
                                    <ApplicationBoardCard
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
