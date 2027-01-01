"use client";

import { useId } from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";

import type { TransactionCategory } from "@/generated/prisma/enums";

import { DatePicker } from "@/components/ui/date-picker";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup } from "@/components/ui/toggle-group";

import { CATEGORIES } from "../constants";
import { CategoryToggle } from "./category-toggles";

type DescriptionFieldProps<TFieldValues extends FieldValues> = {
    control: Control<TFieldValues>;
    name: FieldPath<TFieldValues>;
    isDisabled?: boolean;
    autoFocus?: boolean;
    isClassifying?: boolean;
    onValueChange?: (value: string) => void;
};

function DescriptionField<TFieldValues extends FieldValues>({
    control,
    name,
    isDisabled,
    autoFocus,
    isClassifying,
    onValueChange,
}: DescriptionFieldProps<TFieldValues>) {
    const descriptionInputId = useId();
    const descriptionErrorId = `${descriptionInputId}-error`;

    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => {
                const errorMessage = fieldState.error?.message;

                return (
                    <Field>
                        <FieldLabel htmlFor={descriptionInputId}>Description</FieldLabel>
                        <div className="relative">
                            <Input
                                data-testid="description-input"
                                {...field}
                                id={descriptionInputId}
                                aria-invalid={errorMessage ? true : undefined}
                                aria-describedby={errorMessage ? descriptionErrorId : undefined}
                                disabled={isDisabled}
                                autoFocus={autoFocus}
                                className="pr-9"
                                onChange={(event) => {
                                    field.onChange(event);
                                    onValueChange?.(event.target.value);
                                }}
                            />
                            {isClassifying && (
                                <Spinner
                                    aria-hidden="true"
                                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
                                />
                            )}
                            <span role="status" className="sr-only">
                                {isClassifying ? "Finding a type and category" : ""}
                            </span>
                        </div>
                        {errorMessage && (
                            <FieldError id={descriptionErrorId}>{errorMessage}</FieldError>
                        )}
                    </Field>
                );
            }}
        />
    );
}

type AmountFieldProps<TFieldValues extends FieldValues> = {
    control: Control<TFieldValues>;
    name: FieldPath<TFieldValues>;
    isDisabled?: boolean;
};

function AmountField<TFieldValues extends FieldValues>({
    control,
    name,
    isDisabled,
}: AmountFieldProps<TFieldValues>) {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <Field>
                    <FieldLabel htmlFor={name}>Amount</FieldLabel>
                    <Input
                        id={name}
                        type="number"
                        inputMode="decimal"
                        disabled={isDisabled}
                        value={field.value || ""}
                        onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        onBlur={field.onBlur}
                        ref={field.ref}
                    />
                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                </Field>
            )}
        />
    );
}

type DateFieldProps<TFieldValues extends FieldValues> = {
    control: Control<TFieldValues>;
    name: FieldPath<TFieldValues>;
    isDisabled?: boolean;
};

function DateField<TFieldValues extends FieldValues>({
    control,
    name,
    isDisabled,
}: DateFieldProps<TFieldValues>) {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => (
                <Field>
                    <FieldLabel>Date</FieldLabel>
                    <DatePicker
                        aria-label="Date"
                        isDisabled={isDisabled}
                        value={field.value ? new Date(field.value) : undefined}
                        onChange={(date) => {
                            if (!date) {
                                field.onChange("");
                                return;
                            }
                            field.onChange(
                                new Date(
                                    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
                                ).toISOString(),
                            );
                        }}
                    />
                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                </Field>
            )}
        />
    );
}

type TypeFieldProps<TFieldValues extends FieldValues> = {
    control: Control<TFieldValues>;
    name: FieldPath<TFieldValues>;
    isDisabled?: boolean;
    onUserChange?: () => void;
};

function TypeField<TFieldValues extends FieldValues>({
    control,
    name,
    isDisabled,
    onUserChange,
}: TypeFieldProps<TFieldValues>) {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field: typeField, fieldState }) => (
                <Field>
                    <FieldLabel>Type</FieldLabel>
                    <RadioGroup
                        value={typeField.value}
                        onChange={(value) => {
                            onUserChange?.();
                            typeField.onChange(value);
                        }}
                        className="flex h-8 items-center gap-4"
                        isDisabled={isDisabled}
                    >
                        <div className="flex items-center gap-2">
                            <RadioGroupItem
                                value="expense"
                                id={`${name}-expense`}
                                data-testid="expense-radio-item"
                            ></RadioGroupItem>
                            <FieldLabel htmlFor={`${name}-expense`}>Expense</FieldLabel>
                        </div>
                        <div className="flex items-center gap-2">
                            <RadioGroupItem
                                value="income"
                                id={`${name}-income`}
                                data-testid="income-radio-item"
                            />
                            <FieldLabel htmlFor={`${name}-income`}>Income</FieldLabel>
                        </div>
                    </RadioGroup>
                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                </Field>
            )}
        />
    );
}

type CategoryFieldProps<TFieldValues extends FieldValues> = {
    control: Control<TFieldValues>;
    name: FieldPath<TFieldValues>;
    isDisabled?: boolean;
    onUserChange?: () => void;
};

function CategoryField<TFieldValues extends FieldValues>({
    control,
    name,
    isDisabled,
    onUserChange,
}: CategoryFieldProps<TFieldValues>) {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field: catField, fieldState }) => (
                <Field>
                    <FieldLabel>Category</FieldLabel>
                    <ToggleGroup
                        aria-label="Category"
                        selectedKeys={catField.value ? [catField.value] : []}
                        onSelectionChange={(v) => {
                            onUserChange?.();
                            catField.onChange(([...v][0] || null) as TransactionCategory);
                        }}
                        isDisabled={isDisabled}
                        variant="outline"
                        className="flex flex-wrap gap-2"
                    >
                        {CATEGORIES.map(({ value, label }) => (
                            <CategoryToggle key={value} category={value} label={label} />
                        ))}
                    </ToggleGroup>
                    {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                </Field>
            )}
        />
    );
}

export { DescriptionField, AmountField, DateField, TypeField, CategoryField };
