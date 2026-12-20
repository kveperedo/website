import type { ReactNode } from "react";

import { useRouter } from "@tanstack/react-router";

import type { ApplicationFields } from "@/app/applications/applications.schema";

import { AppContainer } from "@/components/app-container";
import { PageHeader } from "@/components/page-header";
import { BreadcrumbItem, BreadcrumbLink } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardGroup,
    CardHeader,
    CardTitle,
    CardContent,
    CardFooter,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useMediaQuery } from "@/lib/use-media-query";

import {
    ApplicationAppliedAtField,
    ApplicationStatusField,
    CompanyTextField,
    LinkTextField,
    NotesTextareaField,
    PositionTextField,
} from "./application-fields";
import { ApplicationForm, FORM_ID } from "./application-form";

type ApplicationEditorProps = {
    defaultValues: ApplicationFields;
    onSubmit: (data: ApplicationFields) => Promise<void>;
    isSaving: boolean;
    backSearch?: { view: "closed" };
    deleteAction?: ReactNode;
};

export function ApplicationEditor({
    defaultValues,
    onSubmit,
    isSaving,
    backSearch,
    deleteAction,
}: ApplicationEditorProps) {
    const router = useRouter();
    const isMd = useMediaQuery("md");
    const isEditing = Boolean(deleteAction);
    const title = isEditing ? "Edit application" : "New application";
    const actions = (
        <>
            <Button
                variant="secondary"
                className="flex-1 sm:flex-none"
                onPress={() => void router.navigate({ to: "/applications", search: backSearch })}
                isDisabled={isSaving}
            >
                Cancel
            </Button>
            <Button
                className="flex-1 sm:flex-none"
                type="submit"
                form={FORM_ID}
                isDisabled={isSaving}
            >
                {isSaving && <Spinner data-icon="inline-start" />}
                {isEditing ? "Save changes" : "Add application"}
            </Button>
        </>
    );

    return (
        <AppContainer.Root className="flex flex-col">
            <AppContainer.Header>
                <PageHeader title={title}>
                    <BreadcrumbItem>
                        <BreadcrumbLink to="/">Home</BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbItem>
                        <BreadcrumbLink to="/applications" search={backSearch}>
                            Applications
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                </PageHeader>
            </AppContainer.Header>
            <AppContainer.Main className="min-h-0 flex-1">
                <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center-safe p-4">
                    <ApplicationForm
                        defaultValues={defaultValues}
                        onSubmit={onSubmit}
                        isDisabled={isSaving}
                    >
                        {({ isDisabled }) => (
                            <CardGroup className="lg:flex-row">
                                <Card variant="flat" className="min-w-0 flex-1">
                                    <CardHeader variant="flat" className="justify-between gap-2">
                                        <CardTitle variant="flat">Application details</CardTitle>
                                        {deleteAction}
                                    </CardHeader>
                                    <CardContent className="p-4 sm:p-6">
                                        <FieldGroup className="gap-4">
                                            <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
                                                <PositionTextField isDisabled={isDisabled} />
                                                <CompanyTextField isDisabled={isDisabled} />
                                            </div>
                                            <LinkTextField isDisabled={isDisabled} />
                                            {isEditing && (
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <ApplicationStatusField
                                                        isDisabled={isDisabled}
                                                    />
                                                    <ApplicationAppliedAtField
                                                        isDisabled={isDisabled}
                                                    />
                                                </div>
                                            )}
                                        </FieldGroup>
                                    </CardContent>
                                    {isMd && (
                                        <CardFooter className="mt-auto justify-end gap-2 p-3">
                                            {actions}
                                        </CardFooter>
                                    )}
                                </Card>
                                <Card
                                    variant="flat"
                                    className="p-4 sm:p-6 lg:w-xs lg:shrink-0 lg:[&_[data-slot=field]]:flex-1 lg:[&_textarea]:flex-1"
                                >
                                    <NotesTextareaField isDisabled={isDisabled} />
                                </Card>
                            </CardGroup>
                        )}
                    </ApplicationForm>
                </div>
            </AppContainer.Main>
            {!isMd && (
                <AppContainer.Footer>
                    <div className="container mx-auto flex items-center justify-end gap-2 p-3">
                        {actions}
                    </div>
                </AppContainer.Footer>
            )}
        </AppContainer.Root>
    );
}
