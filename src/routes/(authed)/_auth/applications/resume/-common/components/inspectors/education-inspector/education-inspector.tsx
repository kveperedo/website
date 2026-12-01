import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import type { ResumeSelection } from "../../../resume-selection";

import { EntryActions } from "../entry-actions/entry-actions";
import { isEmptyResumeEntry } from "../entry-actions/is-empty-resume-entry";
import { EditorNumberField, EditorTextField } from "../fields/editor-field";
import { SectionInspector } from "../section-inspector";

type EducationInspectorProps = {
    index: number;
    onSelect: (selection: ResumeSelection) => void;
};

const EducationEntryInspector = ({ index, onSelect }: EducationInspectorProps) => {
    const form = useFormContext<ResumeContent>();
    const entry = useWatch({ control: form.control, name: `education.${index}` });
    const { fields, remove } = useFieldArray({ control: form.control, name: "education" });
    return (
        <>
            <EntryActions
                skipDeleteConfirmation={isEmptyResumeEntry(entry)}
                label={`${index + 1} of ${fields.length}`}
                onDelete={() => {
                    remove(index);
                    onSelect({ section: "education" });
                }}
            />
            <EditorTextField
                name={`education.${index}.degree`}
                label="Degree"
                placeholder="Bachelor of Science in Electronics Engineering"
            />
            <EditorTextField
                name={`education.${index}.institution`}
                label="Institution"
                placeholder="Saint Louis University"
            />
            <div className="grid grid-cols-2 gap-3">
                <EditorNumberField name={`education.${index}.startYear`} label="Start year" />
                <EditorNumberField name={`education.${index}.endYear`} label="End year" />
            </div>
        </>
    );
};

export const EducationInspector = ({
    index,
    onSelect,
}: Omit<EducationInspectorProps, "index"> & { index?: number }) => {
    if (index === undefined) {
        return (
            <SectionInspector
                section="education"
                title="Education"
                onSelect={(index) => onSelect({ section: "education", index })}
            />
        );
    }

    return <EducationEntryInspector index={index} onSelect={onSelect} />;
};
