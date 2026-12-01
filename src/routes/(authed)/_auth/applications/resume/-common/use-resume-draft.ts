import { zodResolver } from "@hookform/resolvers/zod";
import { useBlocker, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { useForm, useFormState } from "react-hook-form";
import { toast } from "sonner";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { saveResumeFn } from "@/app/resume/resume.functions";
import { ResumeContentSchema } from "@/app/resume/resume.schema";

import type { ResumeSelection } from "./resume-selection";

import { RESUME_SECTIONS } from "./resume-selection";

type ResumeDraftOptions = {
    resume: ResumeContent;
    onReset: () => void;
    onInvalid: (selection: ResumeSelection) => void;
};

export const useResumeDraft = ({ resume, onReset, onInvalid }: ResumeDraftOptions) => {
    const router = useRouter();
    const saveResume = useServerFn(saveResumeFn);
    const [isSaving, setIsSaving] = useState(false);
    const form = useForm<ResumeContent>({
        resolver: zodResolver(ResumeContentSchema),
        defaultValues: resume,
        mode: "onBlur",
        disabled: isSaving,
    });
    const { isDirty } = useFormState({ control: form.control });

    useBlocker({
        shouldBlockFn: () => !window.confirm("Discard your unsaved resume changes?"),
        disabled: !isDirty,
        enableBeforeUnload: isDirty,
    });

    const saveDraft = form.handleSubmit(
        async (content) => {
            setIsSaving(true);
            try {
                const saved = await saveResume({ data: { content } });
                form.reset(saved);
                onReset();
                await router.invalidate();
            } catch {
                toast.error("Could not save your resume. Please try again.");
            } finally {
                setIsSaving(false);
            }
        },
        (errors) => {
            for (const { key: section } of RESUME_SECTIONS) {
                const error = errors[section];
                if (error) {
                    const index = Array.isArray(error)
                        ? error.findIndex((entry) => entry != null)
                        : -1;
                    onInvalid(index >= 0 ? { section, index } : { section });
                    break;
                }
            }
        },
    );

    const cancelDraft = () => {
        form.reset();
        onReset();
    };

    return { form, isDirty, isSaving, saveDraft, cancelDraft };
};
