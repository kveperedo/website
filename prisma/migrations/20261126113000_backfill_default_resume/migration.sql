-- Backfills the singleton resume with the hand-maintained public/resume.pdf so the editor opens on
-- real content instead of an empty state. Lives in a migration rather than a seed because CI only
-- runs `prisma migrate deploy`; a seed step would never reach production.
-- ON CONFLICT keeps it a no-op on databases that already edited their resume.
INSERT INTO "resumes" ("id", "content", "created_at", "updated_at")
VALUES (
    'default',
    $resume$
    {
        "profile": {
            "fullName": "Kevin Von Erich Peredo",
            "headline": "Senior Frontend Engineer",
            "location": "Philippines",
            "email": "kveperedo@gmail.com",
            "links": [
                { "url": "https://www.kevinperedo.com/" },
                { "url": "https://www.linkedin.com/in/kveperedo/", "label": "LinkedIn" }
            ]
        },
        "summary": "Senior Frontend Engineer with 6+ years of experience building scalable, high-performance web applications using React, Next.js, and TypeScript. Strong expertise in designing reusable component libraries, optimizing frontend architecture, and improving developer experience through modern tooling and state management. Experienced in collaborating with designers and cross-functional teams to deliver accessible, responsive, and user-focused interfaces. Proven ability to mentor engineers, lead frontend initiatives, and drive complex technical projects from concept to production.",
        "experience": [
            {
                "id": "exp-lexagle-tech-lead",
                "position": "Software Engineer Tech Lead",
                "company": "Lexagle Inc.",
                "startDate": { "year": 2023, "month": 11 },
                "endDate": null,
                "highlights": [
                    "Mentor and lead a team of developers through code reviews, architectural guidance, and frontend best practices; facilitate Agile sprint ceremonies including planning, stand-ups, reviews, and retrospectives",
                    "Spearhead the upgrade of the company's tech stack, modernizing dependencies and libraries (React, state management, supporting tooling) to improve performance, maintainability, and access to new platform features",
                    "Strongly collaborate with designers in the creation and rollout of a new internal component library using react-aria-components and Tailwind CSS, leading the transition from a legacy Material UI-based system",
                    "Partner closely with designers to shape accessible, scalable UI components, providing technical feedback on UX decisions, feasibility, and accessibility best practices",
                    "Architected a reusable React data grid framework with sorting and filtering capabilities, designed to integrate seamlessly with existing backend APIs",
                    "Led the incremental migration from Redux Saga to Redux Toolkit, improving developer experience, reducing complexity, and enhancing application performance",
                    "Provide frontend architectural guidance and technical support to cross-functional teams, helping align implementation with shared standards and best practices"
                ]
            },
            {
                "id": "exp-lexagle-junior",
                "position": "Junior Software Engineer",
                "company": "Lexagle Inc.",
                "startDate": { "year": 2021, "month": 5 },
                "endDate": { "year": 2023, "month": 11 },
                "highlights": [
                    "Translated business requirements into functional, scalable frontend and backend features in collaboration with product managers and designers",
                    "Contributed to the internal component library by building reusable components and custom hooks, implementing new features, and advising senior developers on implementation plans",
                    "Conducted proof-of-concept (POC) evaluations of libraries for the company's first component library and presented findings to senior engineers",
                    "Helped migrate the main application from JavaScript to TypeScript, reducing runtime bugs, improving documentation, and enhancing maintainability",
                    "Debugged, troubleshooted, and optimized code to enhance performance, stability, and user experience",
                    "Reviewed code contributions, provided constructive feedback, and assisted teammates in resolving blocked tasks to maintain a high-quality codebase"
                ]
            },
            {
                "id": "exp-sqreem",
                "position": "Software Engineer",
                "company": "SQREEM Technologies Pte.",
                "startDate": { "year": 2020, "month": 2 },
                "endDate": { "year": 2021, "month": 4 },
                "highlights": [
                    "Developed responsive, cross-browser web applications from detailed design wireframes with a focus on performance and accessibility",
                    "Diagnosed and resolved frontend bugs, refactored legacy code, and optimized application performance",
                    "Evaluated and integrated modern web technologies to improve code efficiency and accelerate feature delivery",
                    "Contributed to the maintenance of proprietary and open-source web applications, ensuring compatibility with ongoing updates"
                ]
            }
        ],
        "skills": [
            {
                "id": "skill-frontend",
                "label": "Frontend & Libraries",
                "items": [
                    "React",
                    "Next.js",
                    "TypeScript",
                    "JavaScript (ES6+)",
                    "HTML5",
                    "CSS3",
                    "SCSS",
                    "Tailwind CSS",
                    "Accessibility (WCAG)",
                    "Redux",
                    "React-Aria-Components",
                    "React-Hook-Form",
                    "Material-UI"
                ]
            },
            {
                "id": "skill-backend",
                "label": "Backend",
                "items": ["Node.js", "Express", "PostgreSQL", "Kotlin", "Spring Boot"]
            },
            {
                "id": "skill-tools",
                "label": "Tools & Workflow",
                "items": ["Git", "Figma", "ClickUp", "CI/CD", "Testing (Jest, React Testing Library)"]
            }
        ],
        "education": [
            {
                "id": "edu-slu",
                "degree": "Bachelor of Science in Electronics Engineering",
                "institution": "Saint Louis University",
                "startYear": 2014,
                "endYear": 2019
            }
        ],
        "projects": [
            {
                "id": "project-portfolio",
                "name": "Personal Portfolio",
                "url": "https://www.kevinperedo.com/",
                "year": 2023,
                "summary": "A TanStack Start portfolio that showcases my work and doubles as the source of truth for this resume.",
                "technologies": ["React", "TypeScript", "TanStack Start", "Tailwind CSS", "Cloudflare"]
            },
            {
                "id": "project-noterist",
                "name": "Noterist",
                "url": "https://kp-noterist.web.app/",
                "githubUrl": "https://github.com/kveperedo/noterist",
                "year": 2020,
                "summary": "A note-taking app using React and Redux, designed in Figma and deployed on Firebase, with a scratchpad for quick notes and a formatted note section.",
                "technologies": ["React", "Redux", "Firebase", "JavaScript", "HTML", "CSS"]
            }
        ],
        "certifications": [
            {
                "id": "certification-ai-engineer",
                "name": "The AI Engineer Path",
                "issuer": "Scrimba",
                "year": 2026
            },
            {
                "id": "certification-backend-developer",
                "name": "The Backend Developer Path",
                "issuer": "Scrimba",
                "year": 2026
            },
            {
                "id": "certification-testing-react",
                "name": "Testing React with Jest and Testing Library",
                "issuer": "Udemy",
                "year": 2021
            },
            {
                "id": "certification-modern-react",
                "name": "Modern React with Redux",
                "issuer": "Udemy",
                "year": 2020
            },
            {
                "id": "certification-electronics-engineer",
                "name": "Electronics Engineer and Electronics Technician",
                "issuer": "Professional Regulation Commission",
                "year": 2019
            }
        ]
    }
    $resume$::jsonb,
    NOW(),
    NOW()
)
ON CONFLICT ("id") DO NOTHING;
