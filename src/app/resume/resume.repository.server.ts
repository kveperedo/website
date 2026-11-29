import type { Prisma } from "@/generated/prisma/client";

import { getDb } from "@/app/infra/database/client.server";

import type { ResumeContent } from "./resume.schema";

import { ResumeContentSchema } from "./resume.schema";

export const MASTER_RESUME_ID = "default";

// Prisma's JSON input type doesn't model optional properties.
const toJson = (content: ResumeContent) => content as unknown as Prisma.InputJsonValue;

const parseContent = (content: unknown): ResumeContent => ResumeContentSchema.parse(content);

export const findMasterResume = async () => {
    const resume = await getDb().resume.findUnique({ where: { id: MASTER_RESUME_ID } });

    return resume ? { ...resume, content: parseContent(resume.content) } : null;
};

export const upsertMasterResume = async (content: ResumeContent) => {
    const resume = await getDb().resume.upsert({
        where: { id: MASTER_RESUME_ID },
        create: { id: MASTER_RESUME_ID, content: toJson(content) },
        update: { content: toJson(content) },
    });

    return { ...resume, content: parseContent(resume.content) };
};
