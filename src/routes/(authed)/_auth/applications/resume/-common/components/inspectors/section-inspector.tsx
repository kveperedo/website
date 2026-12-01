import { CaretRightIcon, DotsSixVerticalIcon, PlusIcon } from "@phosphor-icons/react";
import { DropIndicator, useDragAndDrop } from "react-aria-components";
import { useFieldArray, useFormContext } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { Button } from "@/components/ui/button";
import { GridList, GridListItem } from "@/components/ui/grid-list";

type EntrySection = "experience" | "education" | "skills" | "certifications" | "projects";

type ResumeEntry = ResumeContent[EntrySection][number];

const ADD_LABELS: Record<EntrySection, string> = {
    experience: "Add experience",
    education: "Add education",
    skills: "Add skill group",
    certifications: "Add certification",
    projects: "Add project",
};

const createEntry = (section: EntrySection) => {
    const id = crypto.randomUUID();
    const year = new Date().getFullYear();
    switch (section) {
        case "experience":
            return {
                id,
                position: "",
                company: "",
                startDate: { year, month: null },
                endDate: null,
                highlights: [],
            };
        case "education":
            return { id, degree: "", institution: "", startYear: year, endYear: year };
        case "skills":
            return { id, label: "", items: [] };
        case "certifications":
            return { id, name: "", issuer: "", year };
        case "projects":
            return {
                id,
                name: "",
                url: null,
                githubUrl: null,
                year,
                summary: null,
                technologies: [],
            };
    }
};

const describeEntry = (entry: ResumeEntry) => {
    if ("position" in entry) {
        return { title: entry.position, subtitle: entry.company };
    }
    if ("degree" in entry) {
        return { title: entry.degree, subtitle: entry.institution };
    }
    if ("items" in entry) {
        return { title: entry.label, subtitle: entry.items.join(", ") };
    }
    return { title: entry.name, subtitle: "issuer" in entry ? entry.issuer : `${entry.year}` };
};

type SectionInspectorProps = {
    section: EntrySection;
    onSelect: (index: number) => void;
    title: string;
};

export const SectionInspector = ({ section, onSelect, title }: SectionInspectorProps) => {
    const { control } = useFormContext<ResumeContent>();
    const { fields, append, move } = useFieldArray({ control, name: section });
    const entries = fields.map((entry) => {
        const { title, subtitle } = describeEntry(entry);
        return { id: entry.id, title: title || "Untitled", subtitle };
    });
    const { dragAndDropHooks } = useDragAndDrop({
        getItems: (_keys, items: typeof entries) =>
            items.map((entry) => ({ "text/plain": entry.title })),
        onReorder({ keys, target }) {
            const [draggedKey] = keys;
            const from = entries.findIndex((entry) => entry.id === draggedKey);
            const targetIndex = entries.findIndex((entry) => entry.id === target.key);
            if (from === -1 || targetIndex === -1) {
                return;
            }
            const insertionIndex = targetIndex + (target.dropPosition === "after" ? 1 : 0);
            const to = insertionIndex > from ? insertionIndex - 1 : insertionIndex;
            if (from !== to) {
                move(from, to);
            }
        },
        renderDropIndicator: (target) => (
            <DropIndicator
                target={target}
                className="-my-1 h-0.5 bg-transparent data-drop-target:bg-ring"
            />
        ),
    });
    return (
        <div className="flex flex-col gap-2">
            <GridList
                aria-label={title}
                items={entries}
                dragAndDropHooks={dragAndDropHooks}
                onAction={(key) => {
                    const index = entries.findIndex((entry) => entry.id === key);
                    if (index !== -1) {
                        onSelect(index);
                    }
                }}
                renderEmptyState={() => (
                    <p className="text-xs text-muted-foreground">Nothing here yet.</p>
                )}
            >
                {(entry) => (
                    <GridListItem
                        id={entry.id}
                        textValue={entry.title}
                        className="flex cursor-pointer items-center gap-2 border border-border px-2 py-2 transition-colors hover:bg-muted/30 data-dragging:opacity-50"
                    >
                        <Button slot="drag" variant="ghost" size="icon-sm" className="shrink-0">
                            <DotsSixVerticalIcon />
                        </Button>
                        <div className="min-w-0 flex-1">
                            <div className="truncate text-sm text-foreground">{entry.title}</div>
                            {entry.subtitle && (
                                <div className="truncate text-xs text-muted-foreground">
                                    {entry.subtitle}
                                </div>
                            )}
                        </div>
                        <CaretRightIcon
                            aria-hidden="true"
                            className="size-4 shrink-0 text-muted-foreground"
                        />
                    </GridListItem>
                )}
            </GridList>
            <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-1 w-fit"
                onPress={() => {
                    append(createEntry(section), { shouldFocus: false });
                    onSelect(fields.length);
                }}
            >
                <PlusIcon data-icon="inline-start" />
                {ADD_LABELS[section]}
            </Button>
        </div>
    );
};
