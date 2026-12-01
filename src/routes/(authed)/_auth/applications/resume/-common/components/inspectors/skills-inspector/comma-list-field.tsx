import type { FieldPath } from "react-hook-form";

import { useId, useState } from "react";
import { useController, useFormContext } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

const parseItems = (text: string) =>
    text
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);

type CommaListFieldProps = {
    name: string;
    label: string;
    placeholder?: string;
    max?: number;
    isDisabled?: boolean;
};

export const CommaListField = ({
    name,
    label,
    placeholder,
    max,
    isDisabled,
}: CommaListFieldProps) => {
    const form = useFormContext<ResumeContent>();
    const fieldId = useId();
    const { field, fieldState } = useController({
        control: form.control,
        name: name as FieldPath<ResumeContent>,
    });
    const items = Array.isArray(field.value) ? (field.value as Array<string>) : [];
    // Keep trailing commas and spaces while the user types.
    const [text, setText] = useState(() => items.join(", "));
    return (
        <Field className="gap-2">
            <div className="flex items-baseline justify-between gap-2">
                <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
                <span className="font-mono text-xxs text-muted-foreground">
                    {items.length}
                    {max ? `/${max}` : ""}
                </span>
            </div>
            <Textarea
                id={fieldId}
                value={text}
                onChange={(event) => {
                    const next = event.target.value;
                    setText(next);
                    field.onChange(parseItems(next));
                }}
                onBlur={() => {
                    field.onBlur();
                    setText(parseItems(text).join(", "));
                }}
                placeholder={placeholder}
                rows={3}
                disabled={isDisabled}
                aria-invalid={fieldState.error ? true : undefined}
            />
            {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
        </Field>
    );
};
