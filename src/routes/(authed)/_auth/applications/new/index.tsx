import { createFileRoute, useRouter } from "@tanstack/react-router";
import { z } from "zod";

import { ApplicationEditor } from "../-common/components/application-editor";
import { DEFAULT_VALUES, useCreateApplication } from "../-common/components/create-application";

export const Route = createFileRoute("/(authed)/_auth/applications/new/")({
    validateSearch: z.object({ view: z.enum(["active", "closed"]).optional() }),
    head: () => ({ meta: [{ title: "New application | Kevin Von Erich Peredo" }] }),
    component: RouteComponent,
});

function RouteComponent() {
    const router = useRouter();
    const { view } = Route.useSearch();
    const { create, isSaving } = useCreateApplication(() =>
        router.navigate({ to: "/applications" }),
    );

    return (
        <ApplicationEditor
            defaultValues={DEFAULT_VALUES}
            onSubmit={create}
            isSaving={isSaving}
            backSearch={view === "closed" ? { view } : undefined}
        />
    );
}
