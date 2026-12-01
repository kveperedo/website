import { createFileRoute } from "@tanstack/react-router";

import { getResumeFn } from "@/app/resume/resume.functions";

import { ResumeEditor } from "./-common/components/resume-editor/resume-editor";

export const Route = createFileRoute("/(authed)/_auth/applications/resume/")({
    head: () => ({ meta: [{ title: "Resume | Kevin Von Erich Peredo" }] }),
    loader: async () => {
        const resume = await getResumeFn();

        return { resume };
    },
    component: RouteComponent,
});

function RouteComponent() {
    const { resume } = Route.useLoaderData();

    return <ResumeEditor resume={resume} />;
}
