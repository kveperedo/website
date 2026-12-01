import type { FieldPath } from "react-hook-form";

import { useId } from "react";
import { Controller, useFormContext } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type EditorTextFieldProps = {
    name: FieldPath<ResumeContent>;
    label: string;
    placeholder?: string;
    type?: React.HTMLInputTypeAttribute;
    isDisabled?: boolean;
    className?: string;
};

export const EditorTextField = ({
    name,
    label,
    placeholder,
    type,
    isDisabled,
    className,
}: EditorTextFieldProps) => {
    const form = useFormContext<ResumeContent>();
    const fieldId = useId();
    return (
        <Controller
            control={form.control}
            name={name}
            render={({ field, fieldState }) => (
                <Field className={className}>
                    <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
                    <Input
                        id={fieldId}
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={typeof field.value === "string" ? field.value : ""}
                        onChange={(event) =>
                            field.onChange(
                                type === "url" && event.target.value === ""
                                    ? null
                                    : event.target.value,
                            )
                        }
                        type={type}
                        placeholder={placeholder}
                        disabled={isDisabled}
                        aria-invalid={fieldState.error ? true : undefined}
                    />
                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                </Field>
            )}
        />
    );
};

type EditorTextareaFieldProps = EditorTextFieldProps & {
    rows?: number;
    maxLength?: number;
};

export const EditorTextareaField = ({
    name,
    label,
    placeholder,
    isDisabled,
    className,
    rows = 4,
    maxLength,
}: EditorTextareaFieldProps) => {
    const form = useFormContext<ResumeContent>();
    const fieldId = useId();
    return (
        <Controller
            control={form.control}
            name={name}
            render={({ field, fieldState }) => (
                <Field className={cn("gap-2", className)}>
                    <div className="flex items-baseline justify-between gap-2">
                        <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
                        {maxLength && typeof field.value === "string" && (
                            <span className="font-mono text-[10px] text-muted-foreground">
                                {field.value.length}/{maxLength}
                            </span>
                        )}
                    </div>
                    <Textarea
                        id={fieldId}
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        value={typeof field.value === "string" ? field.value : ""}
                        onChange={(event) => field.onChange(event.target.value)}
                        placeholder={placeholder}
                        rows={rows}
                        disabled={isDisabled}
                        aria-invalid={fieldState.error ? true : undefined}
                    />
                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                </Field>
            )}
        />
    );
};

type EditorNumberFieldProps = {
    name: FieldPath<ResumeContent>;
    label: string;
    min?: number;
    max?: number;
    isDisabled?: boolean;
    className?: string;
};

export const EditorNumberField = ({
    name,
    label,
    min = 1900,
    max = 2100,
    isDisabled,
    className,
}: EditorNumberFieldProps) => {
    const form = useFormContext<ResumeContent>();
    const fieldId = useId();
    return (
        <Controller
            control={form.control}
            name={name}
            render={({ field, fieldState }) => (
                <Field className={className}>
                    <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
                    <Input
                        id={fieldId}
                        name={field.name}
                        ref={field.ref}
                        onBlur={field.onBlur}
                        type="number"
                        min={min}
                        max={max}
                        className="font-mono"
                        value={typeof field.value === "number" ? field.value : ""}
                        onChange={(event) =>
                            field.onChange(
                                event.target.value === "" ? 0 : Number(event.target.value),
                            )
                        }
                        disabled={isDisabled}
                        aria-invalid={fieldState.error ? true : undefined}
                    />
                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                </Field>
            )}
        />
    );
};
