import type { ResumeContent } from "./resume.schema";

import { findMasterResume, upsertMasterResume } from "./resume.repository.server";

export const getResume = async (): Promise<ResumeContent> => {
    const stored = await findMasterResume();

    if (!stored) {
        throw new Error("Resume not found.");
    }

    return stored.content;
};

export const saveResume = async (content: ResumeContent) => {
    const saved = await upsertMasterResume(content);

    return saved.content;
};
