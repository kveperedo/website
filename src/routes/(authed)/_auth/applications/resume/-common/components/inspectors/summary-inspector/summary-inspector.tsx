import { MAX_SUMMARY_LENGTH } from "@/app/resume/resume.schema";

import { EditorTextareaField } from "../fields/editor-field";

export const SummaryInspector = () => {
    return (
        <EditorTextareaField
            name="summary"
            label="Summary text"
            rows={10}
            maxLength={MAX_SUMMARY_LENGTH}
        />
    );
};
