"use client";

import type { TransactionCategory } from "@/generated/prisma/enums";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { CATEGORIES, CATEGORY_CHART_COLORS, CATEGORY_LABELS } from "../constants";

type CategoryToggleProps = { category: TransactionCategory; label: string };

export function CategoryToggle({ category, label }: CategoryToggleProps) {
    return (
        <ToggleGroupItem
            id={category}
            className="gap-2 text-muted-foreground data-selected:border-muted-foreground/60 data-selected:bg-muted data-selected:text-foreground"
        >
            <span
                aria-hidden
                className="size-2 shrink-0 rounded-xs"
                style={{ backgroundColor: CATEGORY_CHART_COLORS[category] }}
            />
            {label}
        </ToggleGroupItem>
    );
}

const ALL_CATEGORY_VALUES = CATEGORIES.map(({ value }) => value);

type CategoryTogglesProps = {
    selectedCategories: Array<TransactionCategory>;
    onSelectionChange: (categories: Array<TransactionCategory>) => void;
    label?: string;
};

export function CategoryToggles({
    selectedCategories,
    onSelectionChange,
    label = "Categories",
}: CategoryTogglesProps) {
    const selectedKeys = selectedCategories.length === 0 ? ALL_CATEGORY_VALUES : selectedCategories;

    return (
        <div className="flex flex-col gap-2">
            <p className="text-xs font-medium text-muted-foreground">{label}</p>
            <ToggleGroup
                selectionMode="multiple"
                selectedKeys={selectedKeys}
                onSelectionChange={(keys) => {
                    const isAllCategoriesSelected =
                        selectedCategories.length === 0 ||
                        selectedCategories.length === ALL_CATEGORY_VALUES.length;
                    const hasToggledOneCategory = keys.size === ALL_CATEGORY_VALUES.length - 1;

                    if (isAllCategoriesSelected && hasToggledOneCategory) {
                        const selectedCategory = ALL_CATEGORY_VALUES.find(
                            (value) => !keys.has(value),
                        );

                        onSelectionChange(selectedCategory ? [selectedCategory] : []);
                        return;
                    }

                    onSelectionChange(
                        keys.size === ALL_CATEGORY_VALUES.length
                            ? []
                            : CATEGORIES.filter(({ value }) => keys.has(value)).map(
                                  ({ value }) => value,
                              ),
                    );
                }}
                variant="outline"
                className="flex flex-wrap gap-2"
                aria-label={label}
            >
                {CATEGORIES.map(({ value }) => (
                    <CategoryToggle key={value} category={value} label={CATEGORY_LABELS[value]} />
                ))}
            </ToggleGroup>
        </div>
    );
}
