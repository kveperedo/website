import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { MAX_SKILL_ITEMS } from "@/app/resume/resume.schema";

import type { ResumeSelection } from "../../../resume-selection";

import { EntryActions } from "../entry-actions/entry-actions";
import { isEmptyResumeEntry } from "../entry-actions/is-empty-resume-entry";
import { EditorTextField } from "../fields/editor-field";
import { SectionInspector } from "../section-inspector";
import { CommaListField } from "./comma-list-field";

type SkillsInspectorProps = {
    index: number;
    onSelect: (selection: ResumeSelection) => void;
};

const SkillsEntryInspector = ({ index, onSelect }: SkillsInspectorProps) => {
    const form = useFormContext<ResumeContent>();
    const entry = useWatch({ control: form.control, name: `skills.${index}` });
    const { fields, remove } = useFieldArray({
        control: form.control,
        name: "skills",
    });
    return (
        <>
            <EntryActions
                skipDeleteConfirmation={isEmptyResumeEntry(entry)}
                label={`${index + 1} of ${fields.length}`}
                onDelete={() => {
                    remove(index);
                    onSelect({ section: "skills" });
                }}
            />
            <EditorTextField
                name={`skills.${index}.label`}
                label="Label"
                placeholder="Frontend & Libraries"
            />
            <CommaListField
                name={`skills.${index}.items`}
                label="Skills"
                placeholder="React, Next.js, TypeScript"
                max={MAX_SKILL_ITEMS}
            />
        </>
    );
};

export const SkillsInspector = ({
    index,
    onSelect,
}: Omit<SkillsInspectorProps, "index"> & { index?: number }) => {
    if (index === undefined) {
        return (
            <SectionInspector
                section="skills"
                title="Skills"
                onSelect={(index) => onSelect({ section: "skills", index })}
            />
        );
    }

    return <SkillsEntryInspector index={index} onSelect={onSelect} />;
};
