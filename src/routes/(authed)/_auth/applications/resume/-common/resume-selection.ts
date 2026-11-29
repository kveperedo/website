export const RESUME_SECTIONS = [
    { key: "profile", label: "Profile" },
    { key: "summary", label: "Summary" },
    { key: "experience", label: "Experience" },
    { key: "skills", label: "Skills" },
    { key: "education", label: "Education" },
    { key: "certifications", label: "Certifications" },
    { key: "projects", label: "Projects" },
] as const;

export type ResumeSectionKey = (typeof RESUME_SECTIONS)[number]["key"];

/** Omit `index` to open the section list. */

export type ResumeSelection = {
    section: ResumeSectionKey;
    index?: number;
};
