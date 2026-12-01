import { PlusIcon } from "@phosphor-icons/react";
import { useController, useFormContext } from "react-hook-form";

import type { ResumeContent, ResumeProfileLink } from "@/app/resume/resume.schema";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";

import { ProfileLinkCard } from "./profile-link-card";

const EMPTY_PROFILE_LINK: ResumeProfileLink = { url: "" };

export const ProfileLinksField = () => {
    const form = useFormContext<ResumeContent>();
    const { field, fieldState } = useController({ control: form.control, name: "profile.links" });
    const links = field.value;
    const updateLink = (index: number, updates: Partial<ResumeProfileLink>) => {
        field.onChange(
            links.map((link, linkIndex) => (linkIndex === index ? { ...link, ...updates } : link)),
        );
    };
    const deleteLink = (index: number) => {
        field.onChange(links.filter((_, linkIndex) => linkIndex !== index));
    };

    return (
        <Field className="gap-2">
            <FieldLabel>Links</FieldLabel>
            <div className="flex flex-col gap-3">
                {links.map((link, index) => (
                    <ProfileLinkCard
                        key={index}
                        link={link}
                        index={index}
                        onChange={(updates) => updateLink(index, updates)}
                        onBlur={field.onBlur}
                        onDelete={() => deleteLink(index)}
                    />
                ))}
            </div>
            {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
            <div className="w-fit">
                <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onPress={() => field.onChange([...links, EMPTY_PROFILE_LINK])}
                >
                    <PlusIcon className="size-3" />
                    Add link
                </Button>
            </div>
        </Field>
    );
};
