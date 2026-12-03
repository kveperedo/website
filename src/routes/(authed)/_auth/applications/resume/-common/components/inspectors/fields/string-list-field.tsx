import type { FieldPath } from "react-hook-form";

import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useId } from "react";
import { useController, useFormContext } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type StringListFieldProps = {
    name: string;
    label: string;
    placeholder?: string;
    addLabel?: string;
    max?: number;
    isDisabled?: boolean;
    multiline?: boolean;
    type?: "url";
};

export const StringListField = ({
    name,
    label,
    placeholder,
    addLabel = "Add item",
    max,
    isDisabled,
    multiline = false,
    type,
}: StringListFieldProps) => {
    const form = useFormContext<ResumeContent>();
    const listId = useId();
    const { field, fieldState } = useController({
        control: form.control,
        name: name as FieldPath<ResumeContent>,
    });
    const items = Array.isArray(field.value) ? (field.value as Array<string>) : [];
    const replaceItem = (index: number, value: string) => {
        field.onChange(items.map((item, itemIndex) => (itemIndex === index ? value : item)));
    };
    const removeItem = (index: number) => {
        field.onChange(items.filter((_, itemIndex) => itemIndex !== index));
    };
    const appendItem = () => {
        field.onChange([...items, ""]);
    };
    return (
        <Field className="gap-2">
            <div className="flex items-baseline justify-between gap-2">
                <FieldLabel>{label}</FieldLabel>
                {max !== undefined && (
                    <span className="font-mono text-xxs text-muted-foreground">
                        {items.length}/{max}
                    </span>
                )}
            </div>
            <div className={cn("flex flex-col", (multiline || type === "url") && "gap-2")}>
                {items.map((item, index) => {
                    const itemPath = `${field.name}.${index}` as FieldPath<ResumeContent>;
                    const error = form.getFieldState(itemPath, form.formState).error;
                    const errorId = `${listId}-${index}-error`;
                    const inputProps = {
                        value: item,
                        onChange: (
                            event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
                        ) => replaceItem(index, event.target.value),
                        onBlur: field.onBlur,
                        placeholder,
                        disabled: isDisabled,
                        "aria-label": `${label} ${index + 1}`,
                        "aria-invalid": error ? true : undefined,
                        "aria-describedby": error ? errorId : undefined,
                    };
                    return (
                        <Field key={itemPath} data-invalid={error ? true : undefined}>
                            <div className="flex items-start gap-1">
                                {multiline ? (
                                    <Textarea {...inputProps} />
                                ) : (
                                    <Input
                                        {...inputProps}
                                        type={type}
                                        className={cn(
                                            !type &&
                                                "border-transparent bg-transparent hover:border-subtle md:text-sm dark:bg-transparent",
                                        )}
                                    />
                                )}
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
                                    onPress={() => removeItem(index)}
                                    isDisabled={isDisabled}
                                >
                                    <TrashIcon className="size-3.5" />
                                </Button>
                            </div>
                            {error && <FieldError id={errorId}>{error.message}</FieldError>}
                        </Field>
                    );
                })}
            </div>
            {fieldState.error?.message && <FieldError>{fieldState.error.message}</FieldError>}
            <div className="w-fit">
                <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="w-fit"
                    onPress={appendItem}
                    isDisabled={isDisabled || (max !== undefined && items.length >= max)}
                >
                    <PlusIcon className="size-3" />
                    {addLabel}
                </Button>
            </div>
        </Field>
    );
};
