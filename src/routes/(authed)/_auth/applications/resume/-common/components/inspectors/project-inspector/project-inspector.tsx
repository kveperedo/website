import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import type { ResumeSelection } from "../../../resume-selection";

import { EntryActions } from "../entry-actions/entry-actions";
import { isEmptyResumeEntry } from "../entry-actions/is-empty-resume-entry";
import { EditorNumberField, EditorTextField, EditorTextareaField } from "../fields/editor-field";
import { StringListField } from "../fields/string-list-field";
import { SectionInspector } from "../section-inspector";

type ProjectInspectorProps = {
    index: number;
    onSelect: (selection: ResumeSelection) => void;
};

const ProjectEntryInspector = ({ index, onSelect }: ProjectInspectorProps) => {
    const form = useFormContext<ResumeContent>();
    const entry = useWatch({ control: form.control, name: `projects.${index}` });
    const { fields, remove } = useFieldArray({ control: form.control, name: "projects" });
    return (
        <>
            <EntryActions
                skipDeleteConfirmation={isEmptyResumeEntry(entry)}
                label={`${index + 1} of ${fields.length}`}
                onDelete={() => {
                    remove(index);
                    onSelect({ section: "projects" });
                }}
            />
            <EditorTextField name={`projects.${index}.name`} label="Name" placeholder="Noterist" />
            <div className="grid grid-cols-2 gap-3">
                <EditorNumberField name={`projects.${index}.year`} label="Year" />
                <EditorTextField
                    name={`projects.${index}.url`}
                    label="Live URL"
                    type="url"
                    placeholder="https://example.com"
                />
            </div>
            <EditorTextField
                name={`projects.${index}.githubUrl`}
                label="Repository"
                type="url"
                placeholder="https://github.com/you/project"
            />
            <EditorTextareaField
                name={`projects.${index}.summary`}
                label="Summary"
                rows={3}
                placeholder="What it does and what you built it with."
            />
            <StringListField
                name={`projects.${index}.technologies`}
                label="Technologies"
                placeholder="React"
                addLabel="Add technology"
                max={20}
            />
        </>
    );
};

export const ProjectInspector = ({
    index,
    onSelect,
}: Omit<ProjectInspectorProps, "index"> & { index?: number }) => {
    if (index === undefined) {
        return (
            <SectionInspector
                section="projects"
                title="Projects"
                onSelect={(index) => onSelect({ section: "projects", index })}
            />
        );
    }

    return <ProjectEntryInspector index={index} onSelect={onSelect} />;
};
