import type { ReactNode } from "react";

import { Fragment } from "react";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { ResumeProfileLinkSchema } from "@/app/resume/resume.schema";

import type { ResumeSectionKey } from "../../resume-selection";

import { formatResumeDateRange, formatResumeYearRange } from "../../resume-format";

export type ResumeBlockKind = "header" | "summary" | "section" | "job" | "bullet" | "skill" | "row";

export type ResumeBlock = {
    key: string;
    kind: ResumeBlockKind;
    node: ReactNode;
    section?: ResumeSectionKey;
    /** Headings and job rows must not be left alone at the bottom of a page. */
    keepWithNext?: boolean;
};

const ContactLine = ({ content }: { content: ResumeContent }) => {
    const { profile } = content;
    const links = profile.links.filter(
        (link) => ResumeProfileLinkSchema.shape.url.safeParse(link.url).success,
    );

    return (
        <p className="mt-[6pt]">
            {profile.location}
            {" · "}
            <a href={`mailto:${profile.email}`} className="wrap-anywhere">
                {profile.email}
            </a>
            {links.map((link, index) => (
                <Fragment key={`${index}-${link.url}`}>
                    {" · "}
                    <a href={link.url} className="wrap-anywhere">
                        {link.label || link.url}
                    </a>
                </Fragment>
            ))}
        </p>
    );
};

const SectionTitle = ({ title }: { title: string }) => {
    return <h2 className="text-[17pt]/[1.2] font-bold">{title}</h2>;
};

type ResumeEntryProps = {
    children: ReactNode;
    date: string | number;
    bold?: boolean;
};

const ResumeEntry = ({ children, date, bold }: ResumeEntryProps) => (
    <div className="flex items-baseline justify-between gap-[14pt]">
        <p className={bold ? "font-bold" : undefined}>{children}</p>
        <span className="flex-none whitespace-nowrap italic">{date}</span>
    </div>
);

export const buildResumeBlocks = (content: ResumeContent): Array<ResumeBlock> => {
    const blocks: Array<ResumeBlock> = [];

    blocks.push({
        key: "header",
        kind: "header",
        section: "profile",
        node: (
            <header>
                <h1 className="text-[23pt]/[1.14] font-bold">{content.profile.fullName}</h1>
                <ContactLine content={content} />
                <p className="mt-[10pt] text-[14pt]/[1.2] font-bold">{content.profile.headline}</p>
            </header>
        ),
    });

    blocks.push({
        key: "summary",
        kind: "summary",
        section: "summary",
        node: <p>{content.summary}</p>,
    });

    if (content.experience.length > 0) {
        blocks.push({
            key: "section-experience",
            kind: "section",
            section: "experience",
            node: <SectionTitle title="Experience" />,
            keepWithNext: true,
        });

        content.experience.forEach((experience) => {
            blocks.push({
                key: `experience-${experience.id}`,
                kind: "job",
                section: "experience",
                node: (
                    <ResumeEntry
                        date={formatResumeDateRange(experience.startDate, experience.endDate)}
                        bold
                    >
                        {experience.position}
                        {" — "}
                        {experience.company}
                    </ResumeEntry>
                ),
                keepWithNext: experience.highlights.length > 0,
            });

            experience.highlights.forEach((highlight, highlightIndex) => {
                blocks.push({
                    key: `experience-${experience.id}-highlight-${highlightIndex}`,
                    kind: "bullet",
                    section: "experience",
                    node: <p className="resume-bullet relative pl-[36pt]">{highlight}</p>,
                });
            });
        });
    }

    if (content.skills.length > 0) {
        blocks.push({
            key: "section-skills",
            kind: "section",
            section: "skills",
            node: <SectionTitle title="Skills" />,
            keepWithNext: true,
        });

        content.skills.forEach((group) => {
            blocks.push({
                key: `skill-${group.id}`,
                kind: "skill",
                section: "skills",
                node: (
                    <p>
                        <span className="font-bold">{group.label}:</span> {group.items.join(", ")}
                    </p>
                ),
            });
        });
    }

    if (content.education.length > 0) {
        blocks.push({
            key: "section-education",
            kind: "section",
            section: "education",
            node: <SectionTitle title="Education" />,
            keepWithNext: true,
        });

        content.education.forEach((education) => {
            blocks.push({
                key: `education-${education.id}`,
                kind: "row",
                section: "education",
                node: (
                    <ResumeEntry
                        date={formatResumeYearRange(education.startYear, education.endYear)}
                    >
                        {education.degree}
                        {" — "}
                        {education.institution}
                    </ResumeEntry>
                ),
            });
        });
    }

    if (content.certifications.length > 0) {
        blocks.push({
            key: "section-certifications",
            kind: "section",
            section: "certifications",
            node: <SectionTitle title="Certifications" />,
            keepWithNext: true,
        });

        content.certifications.forEach((certification) => {
            blocks.push({
                key: `certification-${certification.id}`,
                kind: "row",
                section: "certifications",
                node: (
                    <ResumeEntry date={certification.year}>
                        {certification.name}
                        {" — "}
                        {certification.issuer}
                    </ResumeEntry>
                ),
            });
        });
    }

    if (content.projects.length > 0) {
        blocks.push({
            key: "section-projects",
            kind: "section",
            section: "projects",
            node: <SectionTitle title="Projects" />,
            keepWithNext: true,
        });

        content.projects.forEach((project) => {
            blocks.push({
                key: `project-${project.id}`,
                kind: "row",
                section: "projects",
                node: (
                    <ResumeEntry date={project.year}>
                        {project.name}
                        {project.url && (
                            <>
                                {" — "}
                                <a href={project.url}>{project.url}</a>
                            </>
                        )}
                    </ResumeEntry>
                ),
            });
        });
    }

    return blocks;
};
