import { z } from "zod";

export const MAX_SUMMARY_LENGTH = 2_000;
export const MAX_HIGHLIGHT_LENGTH = 400;
export const MAX_HIGHLIGHTS = 10;
export const MAX_SKILL_ITEM_LENGTH = 80;
export const MAX_SKILL_ITEMS = 15;
export const MAX_PROJECTS = 8;
export const MAX_JOB_DESCRIPTION_LENGTH = 20_000;
export const MIN_JOB_DESCRIPTION_LENGTH = 20;

const ResumeItemIdSchema = z.string().trim().min(1).max(100);

const textField = (label: string, max: number) =>
    z
        .string()
        .trim()
        .min(1, `Enter ${label}.`)
        .max(max, `Keep ${label} to ${max.toLocaleString()} characters or fewer.`);

const listItemField = (label: string, max: number) =>
    z
        .string()
        .trim()
        .min(1, `Enter ${label} or remove the empty row.`)
        .max(max, `Keep ${label} to ${max.toLocaleString()} characters or fewer.`);

const YearSchema = z
    .number({ error: "Enter a year." })
    .int("Enter a whole year.")
    .min(1900, "Enter a year from 1900 onwards.")
    .max(2100, "Enter a year up to 2100.");

export const ResumeDateSchema = z.object({
    year: YearSchema,
    /** `null` renders as a year with no month. */
    month: z.number().int().min(1, "Choose a month.").max(12, "Choose a month.").nullable(),
});

export type ResumeDate = z.infer<typeof ResumeDateSchema>;

export const ResumeProfileLinkSchema = z.object({
    url: z.url({
        protocol: /^https?$/,
        error: "Enter a valid HTTP or HTTPS link.",
    }),
    label: z.string().trim().max(60, "Keep a link label to 60 characters or fewer.").optional(),
});

export type ResumeProfileLink = z.infer<typeof ResumeProfileLinkSchema>;

export const ResumeProfileSchema = z.object({
    fullName: textField("your full name", 120),
    headline: textField("a headline", 120),
    location: textField("a location", 120),
    email: z.email({ error: "Enter a valid email address." }),
    links: z.array(ResumeProfileLinkSchema),
});

export type ResumeProfile = z.infer<typeof ResumeProfileSchema>;

const toMonthIndex = ({ year, month }: ResumeDate) => year * 12 + (month ?? 1) - 1;

export const ResumeExperienceSchema = z
    .object({
        id: ResumeItemIdSchema,
        position: textField("a position", 200),
        company: textField("a company", 200),
        startDate: ResumeDateSchema,
        /** `null` renders as "Present". */
        endDate: ResumeDateSchema.nullable(),
        highlights: z
            .array(listItemField("a highlight", MAX_HIGHLIGHT_LENGTH))
            .max(MAX_HIGHLIGHTS, `Keep a role to ${MAX_HIGHLIGHTS} highlights or fewer.`),
    })
    .superRefine((experience, ctx) => {
        if (
            experience.endDate &&
            toMonthIndex(experience.endDate) < toMonthIndex(experience.startDate)
        ) {
            ctx.addIssue({
                code: "custom",
                message: "End date cannot be before the start date.",
                path: ["endDate"],
            });
        }
    });

export type ResumeExperience = z.infer<typeof ResumeExperienceSchema>;

export const ResumeSkillGroupSchema = z.object({
    id: ResumeItemIdSchema,
    label: textField("a group label", 60),
    items: z
        .array(listItemField("a skill", MAX_SKILL_ITEM_LENGTH))
        .max(MAX_SKILL_ITEMS, `Keep a group to ${MAX_SKILL_ITEMS} skills or fewer.`),
});

export type ResumeSkillGroup = z.infer<typeof ResumeSkillGroupSchema>;

export const ResumeEducationSchema = z
    .object({
        id: ResumeItemIdSchema,
        degree: textField("a degree", 200),
        institution: textField("an institution", 200),
        startYear: YearSchema,
        endYear: YearSchema,
    })
    .superRefine((education, ctx) => {
        if (education.endYear < education.startYear) {
            ctx.addIssue({
                code: "custom",
                message: "End year cannot be before the start year.",
                path: ["endYear"],
            });
        }
    });

export type ResumeEducation = z.infer<typeof ResumeEducationSchema>;

export const ResumeProjectSchema = z.object({
    id: ResumeItemIdSchema,
    name: textField("a project name", 200),
    url: z
        .url({ protocol: /^https?$/, error: "Enter a valid http or https link." })
        .nullable()
        .optional(),
    githubUrl: z
        .url({ protocol: /^https?$/, error: "Enter a valid http or https link." })
        .nullable()
        .optional(),
    year: YearSchema,
    /** Only feeds the model's relevance judgement; not printed. */
    summary: z
        .string()
        .trim()
        .max(1_500, "Keep the summary to 1,500 characters or fewer.")
        .nullable()
        .optional(),
    /** Only feeds the model's relevance judgement; not printed. */
    technologies: z
        .array(listItemField("a technology", 60))
        .max(20, "Keep a project to 20 technologies or fewer.")
        .optional(),
});

export type ResumeProject = z.infer<typeof ResumeProjectSchema>;

export const ResumeCertificationSchema = z.object({
    id: ResumeItemIdSchema,
    name: textField("a certification name", 200),
    issuer: textField("an issuer", 200),
    year: YearSchema,
});

export type ResumeCertification = z.infer<typeof ResumeCertificationSchema>;

const collectIds = (content: {
    experience: Array<{ id: string }>;
    skills: Array<{ id: string }>;
    education: Array<{ id: string }>;
    projects: Array<{ id: string }>;
    certifications: Array<{ id: string }>;
}) =>
    [
        ...content.experience,
        ...content.skills,
        ...content.education,
        ...content.projects,
        ...content.certifications,
    ].map((item) => item.id);

export const ResumeContentSchema = z
    .object({
        profile: ResumeProfileSchema,
        summary: z
            .string()
            .trim()
            .min(1, "Enter a summary.")
            .max(
                MAX_SUMMARY_LENGTH,
                `Keep the summary to ${MAX_SUMMARY_LENGTH.toLocaleString()} characters or fewer.`,
            ),
        experience: z
            .array(ResumeExperienceSchema)
            .max(20, "Keep the resume to 20 roles or fewer."),
        skills: z
            .array(ResumeSkillGroupSchema)
            .max(10, "Keep the resume to 10 skill groups or fewer."),
        education: z
            .array(ResumeEducationSchema)
            .max(5, "Keep the resume to 5 education entries or fewer."),
        projects: z
            .array(ResumeProjectSchema)
            .max(MAX_PROJECTS, `Keep the resume to ${MAX_PROJECTS} projects or fewer.`),
        certifications: z
            .array(ResumeCertificationSchema)
            .max(20, "Keep the resume to 20 certifications or fewer."),
    })
    .superRefine((content, ctx) => {
        const seen = new Set<string>();

        for (const id of collectIds(content)) {
            if (seen.has(id)) {
                ctx.addIssue({
                    code: "custom",
                    message: "Two resume items share the same id.",
                });
                return;
            }
            seen.add(id);
        }
    });

export type ResumeContent = z.infer<typeof ResumeContentSchema>;

export const SaveResumeInputSchema = z.object({
    content: ResumeContentSchema,
});

export type SaveResumeInput = z.infer<typeof SaveResumeInputSchema>;

export const GenerateResumeInputSchema = z.object({
    applicationId: z.uuid(),
    jobDescription: z
        .string()
        .trim()
        .min(MIN_JOB_DESCRIPTION_LENGTH, "Paste at least a few lines of the job description.")
        .max(
            MAX_JOB_DESCRIPTION_LENGTH,
            `Job description must be ${MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters or fewer.`,
        ),
});

export type GenerateResumeInput = z.infer<typeof GenerateResumeInputSchema>;
