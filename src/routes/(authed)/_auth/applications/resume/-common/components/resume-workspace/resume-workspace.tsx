import type { ComponentProps, ReactNode } from "react";

import { useId, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { Card, CardGroup } from "@/components/ui/card";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMediaQuery } from "@/lib/use-media-query";

import { useResumeNavigationContext } from "../../use-resume-preview-navigation";
import { ResumeDocument } from "../resume-document/resume-document";
import { ResumePreview } from "../resume-preview/resume-preview";
import { DownloadPdfButton } from "./download-pdf-button";

const DEFAULT_PANEL_LAYOUT = { "resume-preview-pane": 64, "resume-edit-pane": 36 };

const RESUME_VIEWS = [
    { id: "edit", label: "Edit" },
    { id: "preview", label: "Preview" },
] as const;

type ResumeView = (typeof RESUME_VIEWS)[number]["id"];

type ResumeDraftPreviewProps = {
    onPageCountChange: (count: number | null) => void;
};

const ResumeDraftPreview = ({ onPageCountChange }: ResumeDraftPreviewProps) => {
    const { control } = useFormContext<ResumeContent>();
    const content = useWatch({ control, compute: (values) => values });
    const {
        preview: { scrollRef, highlightSection },
    } = useResumeNavigationContext();

    return (
        <ResumePreview className="h-full p-4 sm:p-6" scrollRef={scrollRef}>
            {(zoom) => (
                <ResumeDocument
                    content={content}
                    zoom={zoom}
                    highlightSection={highlightSection}
                    onPageCountChange={onPageCountChange}
                />
            )}
        </ResumePreview>
    );
};

type ResumeWorkspaceProps = {
    editor: ReactNode;
    actions: ReactNode;
};

export const ResumeWorkspace = ({ editor, actions }: ResumeWorkspaceProps) => {
    const [pageCount, setPageCount] = useState<number | null>(null);
    const [mobileView, setMobileView] = useState<ResumeView>("edit");
    const isXl = useMediaQuery("xl");
    const viewsId = useId();

    return (
        <div className="resume-print-container flex min-h-0 flex-1 flex-col p-3 lg:p-4">
            <CardGroup className="resume-workspace min-h-0 flex-1">
                <Card
                    variant="flat"
                    className="print-hide h-12 shrink-0 flex-row items-center justify-between gap-3 px-4"
                >
                    <div className="flex min-w-0 items-baseline gap-2">
                        <span className="text-sm font-medium text-foreground">Resume</span>
                        <span className="rounded-xs bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                            {pageCount === null
                                ? "—"
                                : `${pageCount} ${pageCount === 1 ? "page" : "pages"}`}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        {!isXl && (
                            <Tabs
                                selectedKey={mobileView}
                                onSelectionChange={(key) =>
                                    setMobileView(key === "preview" ? key : "edit")
                                }
                            >
                                <TabsList variant="line" aria-label="Resume view">
                                    {RESUME_VIEWS.map(({ id, label }) => (
                                        <TabsTrigger
                                            key={id}
                                            id={id}
                                            render={(props) => (
                                                <div
                                                    {...(props as ComponentProps<"div">)}
                                                    id={`${viewsId}-${id}-tab`}
                                                    aria-controls={`${viewsId}-${id}-panel`}
                                                />
                                            )}
                                        >
                                            {label}
                                        </TabsTrigger>
                                    ))}
                                </TabsList>
                            </Tabs>
                        )}
                        <DownloadPdfButton isDisabled={pageCount === null} />
                    </div>
                </Card>

                <div className="resume-workspace-body flex min-h-0 flex-1">
                    <ResizablePanelGroup
                        orientation="horizontal"
                        defaultLayout={DEFAULT_PANEL_LAYOUT}
                        className="resume-panel-group relative"
                        data-mobile-view={mobileView}
                    >
                        <ResizablePanel
                            id="resume-preview-pane"
                            minSize="45%"
                            className="resume-print-panel flex min-h-0 flex-col rounded-md bg-card"
                        >
                            <div
                                id={`${viewsId}-preview-panel`}
                                role={isXl ? undefined : "tabpanel"}
                                aria-labelledby={isXl ? undefined : `${viewsId}-preview-tab`}
                                tabIndex={isXl || mobileView !== "preview" ? undefined : 0}
                                className="relative min-h-0 flex-1"
                            >
                                {pageCount === null && (
                                    <div className="print-hide absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-background/40">
                                        <Spinner className="size-5 text-muted-foreground" />
                                        <p className="text-xs text-muted-foreground">
                                            Preparing preview…
                                        </p>
                                    </div>
                                )}
                                <ResumeDraftPreview onPageCountChange={setPageCount} />
                            </div>
                        </ResizablePanel>

                        <ResizableHandle withHandle className="print-hide" />

                        <ResizablePanel
                            id="resume-edit-pane"
                            minSize="30%"
                            maxSize="55%"
                            className="print-hide flex min-h-0 flex-col"
                        >
                            <div
                                id={`${viewsId}-edit-panel`}
                                role={isXl ? undefined : "tabpanel"}
                                aria-labelledby={isXl ? undefined : `${viewsId}-edit-tab`}
                                className="flex min-h-0 flex-1 flex-col"
                            >
                                {editor}
                            </div>
                        </ResizablePanel>
                    </ResizablePanelGroup>
                </div>

                <Card
                    variant="flat"
                    className="print-hide h-14 shrink-0 flex-row items-center justify-end bg-popover px-4"
                >
                    <div className="flex w-full items-center gap-2 md:w-auto">{actions}</div>
                </Card>
            </CardGroup>
        </div>
    );
};
