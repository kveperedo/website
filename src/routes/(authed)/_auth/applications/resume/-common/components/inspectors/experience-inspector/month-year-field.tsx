import { useId, type ReactNode } from "react";
import { useController, useFormContext, type FieldPathByValue } from "react-hook-form";

import type { ResumeContent, ResumeDate } from "@/app/resume/resume.schema";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

const MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

type MonthYearFieldProps = {
    label: string;
    name: FieldPathByValue<ResumeContent, ResumeDate | null>;
    isDisabled?: boolean;
    action?: ReactNode;
    showControls?: boolean;
};

export const MonthYearField = ({
    label,
    name,
    isDisabled,
    action,
    showControls = true,
}: MonthYearFieldProps) => {
    const { control, setValue, getFieldState, formState } = useFormContext<ResumeContent>();
    const { field } = useController({ control, name });
    const value = field.value;
    const monthId = useId();
    const yearId = useId();
    const yearError = getFieldState(`${name}.year`, formState).error;
    const monthError = getFieldState(`${name}.month`, formState).error;
    return (
        <Field className="gap-2">
            <div className="flex min-h-4 items-center justify-between gap-2">
                <FieldLabel htmlFor={monthId}>{label}</FieldLabel>
                {action}
            </div>
            {showControls && value && (
                <div className="flex items-center gap-2">
                    <Select
                        aria-label={`${label} month`}
                        aria-invalid={monthError ? true : undefined}
                        aria-describedby={monthError ? `${monthId}-error` : undefined}
                        className="min-w-0 flex-1"
                        selectedKey={value.month === null ? "none" : String(value.month)}
                        onSelectionChange={(key) => {
                            setValue(
                                name,
                                { ...value, month: key === "none" ? null : Number(key) },
                                { shouldDirty: true, shouldValidate: true },
                            );
                        }}
                        isDisabled={isDisabled}
                    >
                        <SelectTrigger id={monthId} className="w-full text-sm">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem id="none">—</SelectItem>
                            {MONTHS.map((month, index) => (
                                <SelectItem key={month} id={String(index + 1)}>
                                    {month}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Input
                        id={yearId}
                        onBlur={field.onBlur}
                        aria-label={`${label} year`}
                        aria-invalid={yearError ? true : undefined}
                        aria-describedby={yearError ? `${yearId}-error` : undefined}
                        type="number"
                        min={1900}
                        max={2100}
                        className="w-20 shrink-0 font-mono"
                        value={Number.isFinite(value.year) ? value.year : ""}
                        onChange={(event) => {
                            setValue(
                                name,
                                {
                                    ...value,
                                    year:
                                        event.target.value === "" ? 0 : Number(event.target.value),
                                },
                                { shouldDirty: true, shouldValidate: true },
                            );
                        }}
                        disabled={isDisabled}
                    />
                </div>
            )}
            {showControls && monthError && (
                <FieldError id={`${monthId}-error`}>{monthError.message}</FieldError>
            )}
            {showControls && yearError && (
                <FieldError id={`${yearId}-error`}>{yearError.message}</FieldError>
            )}
        </Field>
    );
};

export const MONTH_LABELS = MONTHS;
