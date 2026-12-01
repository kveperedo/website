import type { ResumeContent } from "./resume.schema";

export const RESUME_FIXTURE: ResumeContent = {
    profile: {
        fullName: "Test Person",
        headline: "Frontend Engineer",
        location: "Philippines",
        email: "test@example.com",
        links: [
            { url: "https://example.com/" },
            { url: "https://www.linkedin.com/in/test/", label: "LinkedIn" },
        ],
    },
    summary: "Frontend engineer focused on design systems and developer experience.",
    experience: [
        {
            id: "exp-lead",
            position: "Software Engineer Tech Lead",
            company: "Lexagle Inc.",
            startDate: { year: 2023, month: 11 },
            endDate: null,
            highlights: ["Led the design system rewrite", "Mentored four engineers"],
        },
        {
            id: "exp-junior",
            position: "Junior Software Engineer",
            company: "Lexagle Inc.",
            startDate: { year: 2021, month: 5 },
            endDate: { year: 2023, month: 11 },
            highlights: ["Migrated the application to TypeScript"],
        },
    ],
    skills: [
        { id: "skill-frontend", label: "Frontend", items: ["React", "TypeScript"] },
        { id: "skill-backend", label: "Backend", items: ["Node.js"] },
    ],
    education: [
        {
            id: "edu-slu",
            degree: "Bachelor of Science in Electronics Engineering",
            institution: "Saint Louis University",
            startYear: 2014,
            endYear: 2019,
        },
    ],
    projects: [
        {
            id: "project-portfolio",
            name: "Personal Portfolio",
            url: "https://example.com/",
            year: 2023,
        },
        {
            id: "project-noterist",
            name: "Noterist",
            url: "https://example.com/noterist",
            year: 2020,
        },
    ],
    certifications: [
        {
            id: "certification-ai-engineer",
            name: "The AI Engineer Path",
            issuer: "Scrimba",
            year: 2026,
        },
    ],
};
