import type { ChartConfig } from "@/components/ui/chart";
import type { TransactionCategory } from "@/generated/prisma/enums";

export const CATEGORIES: Array<{ value: TransactionCategory; label: string }> = [
    { value: "food_drinks", label: "Food & Drinks" },
    { value: "groceries_household", label: "Groceries & Household" },
    { value: "transportation", label: "Transport" },
    { value: "bills_utilities", label: "Bills & Utilities" },
    { value: "health_wellness", label: "Health" },
    { value: "hobbies_lifestyle", label: "Hobbies & Lifestyle" },
    { value: "financial", label: "Financial" },
];

export const CATEGORY_LABELS: Record<TransactionCategory, string> = {
    food_drinks: "Food & Drinks",
    groceries_household: "Groceries",
    transportation: "Transport",
    bills_utilities: "Bills",
    health_wellness: "Health",
    hobbies_lifestyle: "Hobbies",
    financial: "Financial",
};

export const TRANSACTION_TYPE_COLORS = {
    income: "text-mint",
    expense: "text-destructive",
} as const;

export const CATEGORY_CHART_COLORS: Record<TransactionCategory, string> = {
    food_drinks: "#f97316",
    groceries_household: "#14b8a6",
    transportation: "#3b82f6",
    bills_utilities: "#f43f5e",
    health_wellness: "#10b981",
    hobbies_lifestyle: "#8b5cf6",
    financial: "#eab308",
};

export const CATEGORY_CHART_CONFIG: ChartConfig = Object.fromEntries(
    CATEGORIES.map(({ value }) => [
        value,
        { label: CATEGORY_LABELS[value], color: CATEGORY_CHART_COLORS[value] },
    ]),
) satisfies ChartConfig;
