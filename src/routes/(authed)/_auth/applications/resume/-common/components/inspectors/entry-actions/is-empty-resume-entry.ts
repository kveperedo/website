import type { ResumeContent } from "@/app/resume/resume.schema";

type ResumeEntry =
    | ResumeContent["experience"][number]
    | ResumeContent["education"][number]
    | ResumeContent["skills"][number]
    | ResumeContent["certifications"][number]
    | ResumeContent["projects"][number];

const CURRENT_YEAR = new Date().getFullYear();

export const isEmptyResumeEntry = (entry: ResumeEntry | undefined, currentYear = CURRENT_YEAR) => {
    if (!entry) {
        return false;
    }

    const hasText = (value: string | null | undefined) => Boolean(value?.trim());

    if ("position" in entry) {
        return (
            !hasText(entry.position) &&
            !hasText(entry.company) &&
            !entry.highlights.some(hasText) &&
            entry.startDate.year === currentYear &&
            entry.startDate.month === null &&
            entry.endDate === null
        );
    }

    if ("degree" in entry) {
        return (
            !hasText(entry.degree) &&
            !hasText(entry.institution) &&
            entry.startYear === currentYear &&
            entry.endYear === currentYear
        );
    }

    if ("items" in entry) {
        return !hasText(entry.label) && !entry.items.some(hasText);
    }

    if ("issuer" in entry) {
        return !hasText(entry.name) && !hasText(entry.issuer) && entry.year === currentYear;
    }

    return (
        !hasText(entry.name) &&
        !hasText(entry.url) &&
        !hasText(entry.githubUrl) &&
        !hasText(entry.summary) &&
        !entry.technologies?.some(hasText) &&
        entry.year === currentYear
    );
};
