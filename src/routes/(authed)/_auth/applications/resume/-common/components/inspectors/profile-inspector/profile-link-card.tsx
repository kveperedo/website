import { TrashIcon } from "@phosphor-icons/react";
import { useId } from "react";
import { useFormContext } from "react-hook-form";

import type { ResumeContent, ResumeProfileLink } from "@/app/resume/resume.schema";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type ProfileLinkCardProps = {
    link: ResumeProfileLink;
    index: number;
    onChange: (updates: Partial<ResumeProfileLink>) => void;
    onBlur: () => void;
    onDelete: () => void;
};

export const ProfileLinkCard = ({
    link,
    index,
    onChange,
    onBlur,
    onDelete,
}: ProfileLinkCardProps) => {
    const form = useFormContext<ResumeContent>();
    const fieldId = useId();
    const urlError = form.getFieldState(`profile.links.${index}.url`, form.formState).error;
    const labelError = form.getFieldState(`profile.links.${index}.label`, form.formState).error;
    const urlErrorId = `${fieldId}-url-error`;
    const labelErrorId = `${fieldId}-label-error`;
    const isEmpty = !link.url.trim() && !link.label?.trim();

    const deleteButton = (
        <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove link ${index + 1}`}
            onPress={isEmpty ? onDelete : undefined}
        >
            <TrashIcon className="size-3.5" />
        </Button>
    );

    return (
        <Card size="sm" className="gap-2 bg-card/30 shadow-none backdrop-blur-none">
            <CardHeader className="items-center">
                <CardTitle className="text-xs font-normal text-muted-foreground">
                    Link {index + 1}
                </CardTitle>
                <CardAction>
                    {isEmpty ? (
                        deleteButton
                    ) : (
                        <AlertDialogTrigger>
                            {deleteButton}
                            <AlertDialog>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Remove this link?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This removes the link from your draft. Your saved resume
                                        updates only when you click Save.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel autoFocus>Cancel</AlertDialogCancel>
                                    <AlertDialogAction variant="destructive" onPress={onDelete}>
                                        Remove
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialog>
                        </AlertDialogTrigger>
                    )}
                </CardAction>
            </CardHeader>
            <CardContent className="grid gap-2">
                <Field>
                    <FieldLabel htmlFor={`${fieldId}-url`}>URL</FieldLabel>
                    <Input
                        id={`${fieldId}-url`}
                        value={link.url}
                        onChange={(event) => onChange({ url: event.target.value })}
                        onBlur={onBlur}
                        placeholder="https://github.com/username"
                        type="url"
                        aria-invalid={urlError ? true : undefined}
                        aria-describedby={urlError ? urlErrorId : undefined}
                    />
                    {urlError && <FieldError id={urlErrorId}>{urlError.message}</FieldError>}
                </Field>
                <Field>
                    <FieldLabel htmlFor={`${fieldId}-label`}>Label (optional)</FieldLabel>
                    <Input
                        id={`${fieldId}-label`}
                        value={link.label ?? ""}
                        onChange={(event) => onChange({ label: event.target.value || undefined })}
                        onBlur={onBlur}
                        placeholder="Label"
                        aria-invalid={labelError ? true : undefined}
                        aria-describedby={labelError ? labelErrorId : undefined}
                    />
                    {labelError && <FieldError id={labelErrorId}>{labelError.message}</FieldError>}
                </Field>
            </CardContent>
        </Card>
    );
};
