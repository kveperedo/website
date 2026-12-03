import {
    TextAlignLeftIcon,
    MedalIcon,
    BriefcaseIcon,
    FolderIcon,
    GraduationCapIcon,
    UserIcon,
    WrenchIcon,
} from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { ResumeSectionKey } from "../../resume-selection";

import { RESUME_SECTIONS } from "../../resume-selection";
import { useResumeNavigationContext } from "../../use-resume-preview-navigation";
import { ResumeInspector } from "../resume-inspector/resume-inspector";

const SECTION_ICONS: Record<ResumeSectionKey, typeof UserIcon> = {
    profile: UserIcon,
    summary: TextAlignLeftIcon,
    experience: BriefcaseIcon,
    skills: WrenchIcon,
    education: GraduationCapIcon,
    certifications: MedalIcon,
    projects: FolderIcon,
};

export const ResumePanel = () => {
    const { selection, selectSection } = useResumeNavigationContext();

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <nav
                aria-label="Resume sections"
                className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-2 py-2"
            >
                {RESUME_SECTIONS.map((item) => {
                    const Icon = SECTION_ICONS[item.key];
                    const isActive = item.key === selection.section;

                    return (
                        <Button
                            key={item.key}
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={item.label}
                            aria-pressed={isActive}
                            onPress={() => selectSection(item.key)}
                            className={cn(isActive && "bg-muted text-foreground")}
                        >
                            <Icon className="size-4" />
                        </Button>
                    );
                })}
            </nav>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <ResumeInspector />
            </div>
        </div>
    );
};
