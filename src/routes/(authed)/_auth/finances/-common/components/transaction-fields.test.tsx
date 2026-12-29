import { renderToStaticMarkup } from "react-dom/server";
import { useForm, type FieldErrors } from "react-hook-form";
import { describe, expect, it } from "vitest";

import { DescriptionField } from "./transaction-fields";

type DescriptionFormValues = {
    description: string;
    secondaryDescription: string;
};

type DescriptionFieldHarnessProps = {
    errors?: FieldErrors<DescriptionFormValues>;
    renderSecondaryDescription?: boolean;
};

function DescriptionFieldHarness({
    errors,
    renderSecondaryDescription = false,
}: DescriptionFieldHarnessProps) {
    const { control } = useForm<DescriptionFormValues>({
        defaultValues: { description: "Groceries", secondaryDescription: "Rent" },
        errors,
    });

    return (
        <>
            <DescriptionField control={control} name="description" />
            {renderSecondaryDescription && (
                <DescriptionField control={control} name="secondaryDescription" />
            )}
        </>
    );
}

function getDescriptionInputAttributes(html: string) {
    const inputTag = html.match(/<input[^>]*data-testid="description-input"[^>]*>/)?.[0];

    if (!inputTag) {
        throw new Error("Description input was not rendered");
    }

    return inputTag;
}

function getAttribute(tag: string, attribute: string) {
    return tag.match(new RegExp(`(?:^|\\s)${attribute}="([^"]*)"`))?.[1];
}

describe("DescriptionField", () => {
    it("associates the Description label with a unique input id", () => {
        const html = renderToStaticMarkup(<DescriptionFieldHarness renderSecondaryDescription />);

        const labelTargets = [
            ...html.matchAll(/<label[^>]*for="([^"]+)"[^>]*>Description<\/label>/g),
        ].map((match) => match[1]);
        const inputTags = [
            ...html.matchAll(/<input[^>]*data-testid="description-input"[^>]*>/g),
        ].map((match) => match[0]);
        const inputIds = inputTags.map((tag) => getAttribute(tag, "id"));

        expect(labelTargets).toHaveLength(2);
        expect(inputIds).toHaveLength(2);
        expect(labelTargets).toEqual(inputIds);
        expect(new Set(inputIds).size).toBe(2);
        expect(inputIds.every(Boolean)).toBe(true);
    });

    it("links validation errors and clears the linkage when resolved", () => {
        const invalidHtml = renderToStaticMarkup(
            <DescriptionFieldHarness
                errors={{
                    description: { type: "custom", message: "Description is required" },
                }}
            />,
        );
        const invalidInputTag = getDescriptionInputAttributes(invalidHtml);
        const inputId = getAttribute(invalidInputTag, "id");
        const describedBy = getAttribute(invalidInputTag, "aria-describedby");
        const errorElementTag = invalidHtml.match(
            /<div[^>]*data-slot="field-error"[^>]*>Description is required<\/div>/,
        )?.[0];

        expect(getAttribute(invalidInputTag, "aria-invalid")).toBe("true");
        expect(errorElementTag).toBeDefined();
        expect(getAttribute(errorElementTag ?? "", "id")).toBe(describedBy);
        expect(describedBy).not.toBe(inputId);

        const validHtml = renderToStaticMarkup(<DescriptionFieldHarness />);
        const validInputTag = getDescriptionInputAttributes(validHtml);

        expect(getAttribute(validInputTag, "aria-invalid")).toBeUndefined();
        expect(getAttribute(validInputTag, "aria-describedby")).toBeUndefined();
        expect(validHtml).not.toContain('data-slot="field-error"');
    });
});
