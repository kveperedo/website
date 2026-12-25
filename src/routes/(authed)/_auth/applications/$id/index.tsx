import { createFileRoute, redirect, useCanGoBack, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import type { ApplicationFields } from "@/app/applications/applications.schema";

import {
    getApplicationByIdFn,
    updateApplicationFn,
} from "@/app/applications/applications.functions";
import { databaseDateToDateOnly } from "@/lib/date-only";

import { ApplicationEditor } from "../-common/components/application-editor";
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
    const router = useRouter();
    const canGoBack = useCanGoBack();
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

    const handleSubmit = async (data: ApplicationFields) => {
        setIsSaving(true);
        try {
            await updateApplication({ data: { id: application.id, data } });
            await router.invalidate({ sync: true });

            if (canGoBack) {
                router.history.back();
            } else {
                const fallbackSearch = CLOSED_APPLICATION_STATUSES.includes(data.status)
                    ? { view: "closed" as const }
                    : undefined;
                await router.navigate({ to: "/applications", search: fallbackSearch });
            }
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <ApplicationEditor
            defaultValues={defaultValues}
            isSaving={isSaving}
            onSubmit={handleSubmit}
            backSearch={backSearch}
            deleteAction={
                <DeleteApplicationButton
                    applicationId={application.id}
                    onDeleted={() => router.navigate({ to: "/applications", search: backSearch })}
                />
            }
        />
    );
}
