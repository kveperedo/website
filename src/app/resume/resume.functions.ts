import { createServerFn } from "@tanstack/react-start";

import { authMiddleware } from "../auth/auth.middleware";
import { createRateLimitMiddleware } from "../infra/rate-limit/rate-limit.middleware";
import { SaveResumeInputSchema } from "./resume.schema";
import { getResume, saveResume } from "./resume.service.server";

export const getResumeFn = createServerFn().middleware([authMiddleware]).handler(getResume);

export const saveResumeFn = createServerFn({ method: "POST" })
    .middleware([authMiddleware, createRateLimitMiddleware()])
    .validator(SaveResumeInputSchema)
    .handler(async ({ data }) => {
        return await saveResume(data.content);
    });
