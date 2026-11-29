import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import type { ResumeSelection } from "../../../resume-selection";

import { EntryActions } from "../entry-actions/entry-actions";
import { isEmptyResumeEntry } from "../entry-actions/is-empty-resume-entry";
import { EditorNumberField, EditorTextField } from "../fields/editor-field";
import { SectionInspector } from "../section-inspector";

type CertificationInspectorProps = {
    index: number;
    onSelect: (selection: ResumeSelection) => void;
};

const CertificationEntryInspector = ({ index, onSelect }: CertificationInspectorProps) => {
    const form = useFormContext<ResumeContent>();
    const entry = useWatch({ control: form.control, name: `certifications.${index}` });
    const { fields, remove } = useFieldArray({
        control: form.control,
        name: "certifications",
    });
    return (
        <>
            <EntryActions
                skipDeleteConfirmation={isEmptyResumeEntry(entry)}
                label={`${index + 1} of ${fields.length}`}
                onDelete={() => {
                    remove(index);
                    onSelect({ section: "certifications" });
                }}
            />
            <EditorTextField
                name={`certifications.${index}.name`}
                label="Name"
                placeholder="The AI Engineer Path"
            />
            <EditorTextField
                name={`certifications.${index}.issuer`}
                label="Issuer"
                placeholder="Scrimba"
            />
            <EditorNumberField name={`certifications.${index}.year`} label="Year" />
        </>
    );
};

export const CertificationInspector = ({
    index,
    onSelect,
}: Omit<CertificationInspectorProps, "index"> & { index?: number }) => {
    if (index === undefined) {
        return (
            <SectionInspector
                section="certifications"
                title="Certifications"
                onSelect={(index) => onSelect({ section: "certifications", index })}
            />
        );
    }

    return <CertificationEntryInspector index={index} onSelect={onSelect} />;
};
