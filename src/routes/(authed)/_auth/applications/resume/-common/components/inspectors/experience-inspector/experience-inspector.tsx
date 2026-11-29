import { useFieldArray, useFormContext, useWatch } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { MAX_HIGHLIGHTS } from "@/app/resume/resume.schema";
import { FieldError } from "@/components/ui/field";

import type { ResumeSelection } from "../../../resume-selection";

import { EntryActions } from "../entry-actions/entry-actions";
import { isEmptyResumeEntry } from "../entry-actions/is-empty-resume-entry";
import { EditorTextField } from "../fields/editor-field";
import { StringListField } from "../fields/string-list-field";
import { SectionInspector } from "../section-inspector";
import { MonthYearField } from "./month-year-field";

const currentYear = new Date().getFullYear();

const CurrentRoleToggle = ({ index }: { index: number }) => {
    const form = useFormContext<ResumeContent>();
    const startDate = useWatch({ control: form.control, name: `experience.${index}.startDate` });
    const endDate = useWatch({ control: form.control, name: `experience.${index}.endDate` });
    return (
        <label className="flex cursor-pointer items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
            <input
                type="checkbox"
                className="size-3.5 accent-primary"
                checked={endDate == null}
                onChange={(event) => {
                    const start = startDate ?? { year: currentYear, month: null };
                    form.setValue(
                        `experience.${index}.endDate`,
                        event.target.checked ? null : { year: start.year, month: start.month },
                        { shouldDirty: true, shouldValidate: true },
                    );
                }}
            />
            Current role
        </label>
    );
};

type ExperienceInspectorProps = {
    index: number;
    onSelect: (selection: ResumeSelection) => void;
};

const ExperienceEntryInspector = ({ index, onSelect }: ExperienceInspectorProps) => {
    const form = useFormContext<ResumeContent>();
    const entry = useWatch({ control: form.control, name: `experience.${index}` });
    const { fields, remove } = useFieldArray({ control: form.control, name: "experience" });
    const endDate = useWatch({ control: form.control, name: `experience.${index}.endDate` });
    const error = form.formState.errors.experience?.[index]?.endDate;
    const isCurrent = endDate == null;
    return (
        <>
            <EntryActions
                skipDeleteConfirmation={isEmptyResumeEntry(entry)}
                label={`${index + 1} of ${fields.length}`}
                onDelete={() => {
                    remove(index);
                    onSelect({ section: "experience" });
                }}
            />
            <div className="grid gap-3">
                <EditorTextField name={`experience.${index}.position`} label="Position" />
                <EditorTextField name={`experience.${index}.company`} label="Company" />
            </div>
            <div className="grid gap-3">
                <MonthYearField name={`experience.${index}.startDate`} label="Start date" />
                <div className="flex flex-col gap-2">
                    <MonthYearField
                        label="End date"
                        name={`experience.${index}.endDate`}
                        showControls={!isCurrent}
                        action={<CurrentRoleToggle index={index} />}
                    />
                    {!isCurrent && error && <FieldError>{error.message}</FieldError>}
                </div>
            </div>
            <StringListField
                name={`experience.${index}.highlights`}
                label="Highlights"
                placeholder="What you did and the effect it had."
                addLabel="Add highlight"
                max={MAX_HIGHLIGHTS}
                multiline
            />
        </>
    );
};

export const ExperienceInspector = ({
    index,
    onSelect,
}: Omit<ExperienceInspectorProps, "index"> & { index?: number }) => {
    if (index === undefined) {
        return (
            <SectionInspector
                section="experience"
                title="Experience"
                onSelect={(index) => onSelect({ section: "experience", index })}
            />
        );
    }

    return <ExperienceEntryInspector index={index} onSelect={onSelect} />;
};
