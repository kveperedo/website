import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import type { ApplicationFields } from "@/app/applications/applications.schema";

import {
    getApplicationByIdFn,
    updateApplicationFn,
} from "@/app/applications/applications.functions";
import { AppContainer } from "@/components/app-container";
import { PageHeader } from "@/components/page-header";
import { BreadcrumbItem, BreadcrumbLink } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardGroup } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { databaseDateToDateOnly } from "@/lib/date-only";
import { useMediaQuery } from "@/lib/use-media-query";

import {
    ApplicationAppliedAtField,
    ApplicationStatusField,
    CompanyTextField,
    LinkTextField,
    NotesTextareaField,
    PositionTextField,
} from "../-common/components/application-fields";
import { ApplicationForm, FORM_ID } from "../-common/components/application-form";
import { DeleteApplicationButton } from "../-common/components/delete-application-button";
import { CLOSED_APPLICATION_STATUSES } from "../-common/constants";

export const Route = createFileRoute("/(authed)/_auth/applications/$id/")({
    loader: async ({ params }) => {
        const application = await getApplicationByIdFn({ data: params.id });

        if (!application) {
            throw redirect({ to: "/applications" });
        }

        return { application };
    },
    head: ({ loaderData }) => ({
        meta: [
            {
                title: `${loaderData?.application.position ?? "Application"} | Kevin Von Erich Peredo`,
            },
        ],
    }),
    component: RouteComponent,
});

function RouteComponent() {
    const isMd = useMediaQuery("md");
    const router = useRouter();
    const { application } = Route.useLoaderData();
    const updateApplication = useServerFn(updateApplicationFn);
    const [isSaving, setIsSaving] = useState(false);

    const defaultValues: ApplicationFields = {
        position: application.position,
        company: application.company,
        link: application.link,
        status: application.status,
        appliedAt: application.appliedAt ? databaseDateToDateOnly(application.appliedAt) : null,
        notes: application.notes,
    };

    const backSearch = CLOSED_APPLICATION_STATUSES.includes(application.status)
        ? { view: "closed" as const }
        : undefined;

    const handleBack = () => {
        void router.navigate({ to: "/applications", search: backSearch });
    };

    const handleSubmit = async (data: ApplicationFields) => {
        setIsSaving(true);
        try {
            await updateApplication({ data: { id: application.id, data } });
            await router.invalidate();
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <AppContainer.Root className="flex flex-col">
            <AppContainer.Header>
                <PageHeader title="Edit application">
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
            <AppContainer.Main className="flex-1">
                <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4 md:pb-20">
                    <ApplicationForm
                        defaultValues={defaultValues}
                        onSubmit={handleSubmit}
                        isDisabled={isSaving}
                    >
                        {({ isDisabled }) => (
                            <CardGroup>
                                <Card variant="flat" className="gap-5 p-4 sm:p-6">
                                    <h2 className="text-sm font-medium">Position details</h2>
                                    <div className="grid gap-5 lg:grid-cols-2">
                                        <PositionTextField isDisabled={isDisabled} />
                                        <CompanyTextField isDisabled={isDisabled} />
                                    </div>

                                    <div className="grid gap-5 lg:grid-cols-2">
                                        <ApplicationStatusField isDisabled={isDisabled} />
                                        <LinkTextField isDisabled={isDisabled} />
                                    </div>
                                </Card>
                                <Card variant="flat" className="gap-5 p-4 sm:p-6">
                                    <h2 className="text-sm font-medium">Application history</h2>
                                    <FieldGroup>
                                        <ApplicationAppliedAtField isDisabled={isDisabled} />
                                        <NotesTextareaField isDisabled={isDisabled} />
                                    </FieldGroup>
                                </Card>
                            </CardGroup>
                        )}
                    </ApplicationForm>
                    <DeleteApplicationButton
                        applicationId={application.id}
                        onDeleted={() =>
                            router.navigate({ to: "/applications", search: backSearch })
                        }
                    />
                </div>
            </AppContainer.Main>
            <AppContainer.Footer>
                <div className="container mx-auto flex h-16 w-full items-center justify-end gap-4 px-4">
                    <Button
                        variant="secondary"
                        className={!isMd ? "flex-1" : undefined}
                        onPress={handleBack}
                        isDisabled={isSaving}
                    >
                        Cancel
                    </Button>
                    <Button
                        className={!isMd ? "flex-1" : undefined}
                        type="submit"
                        form={FORM_ID}
                        isDisabled={isSaving}
                    >
                        {isSaving && <Spinner data-icon="inline-start" />}
                        Save changes
                    </Button>
                </div>
            </AppContainer.Footer>
        </AppContainer.Root>
    );
}
