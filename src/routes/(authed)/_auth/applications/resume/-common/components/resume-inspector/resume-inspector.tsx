import type { ReactNode } from "react";

import { CaretLeftIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

import type { ResumeSectionKey } from "../../resume-selection";

import { useResumeNavigationContext } from "../../use-resume-preview-navigation";
import { CertificationInspector } from "../inspectors/certification-inspector/certification-inspector";
import { EducationInspector } from "../inspectors/education-inspector/education-inspector";
import { ExperienceInspector } from "../inspectors/experience-inspector/experience-inspector";
import { ProfileInspector } from "../inspectors/profile-inspector/profile-inspector";
import { ProjectInspector } from "../inspectors/project-inspector/project-inspector";
import { SkillsInspector } from "../inspectors/skills-inspector/skills-inspector";
import { SummaryInspector } from "../inspectors/summary-inspector/summary-inspector";

const TITLES: Record<ResumeSectionKey, string> = {
    profile: "Profile",
    summary: "Summary",
    experience: "Experience",
    skills: "Skills",
    education: "Education",
    certifications: "Certifications",
    projects: "Projects",
};

export const ResumeInspector = () => {
    const { selection, selectEntry, backToSection } = useResumeNavigationContext();
    const { section, index } = selection;

    const renderBody = (): ReactNode => {
        switch (section) {
            case "profile":
                return <ProfileInspector />;
            case "summary":
                return <SummaryInspector />;
            case "skills":
                return <SkillsInspector index={index} onSelect={selectEntry} />;
            case "experience":
                return <ExperienceInspector index={index} onSelect={selectEntry} />;
            case "education":
                return <EducationInspector index={index} onSelect={selectEntry} />;
            case "certifications":
                return <CertificationInspector index={index} onSelect={selectEntry} />;
            case "projects":
                return <ProjectInspector index={index} onSelect={selectEntry} />;
        }
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col gap-px">
            <div className="flex h-11 shrink-0 items-center gap-1 rounded-md bg-card px-2">
                {index !== undefined && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Back to list"
                        onPress={backToSection}
                    >
                        <CaretLeftIcon className="size-4" />
                    </Button>
                )}
                <span className="truncate px-1 text-xs font-medium text-foreground">
                    {TITLES[section]}
                </span>
            </div>
            <ScrollArea className="min-h-0 flex-1 rounded-md bg-card">
                <div className="flex flex-col gap-4 p-4">{renderBody()}</div>
            </ScrollArea>
        </div>
    );
};
