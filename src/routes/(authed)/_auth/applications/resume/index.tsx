import { createFileRoute } from "@tanstack/react-router";
import { Provider } from "react-aria-components";
import { FormProvider } from "react-hook-form";

import { getResumeFn } from "@/app/resume/resume.functions";
import { AppContainer } from "@/components/app-container";
import { BackButton } from "@/components/back-button";
import { PageHeader } from "@/components/page-header";
import { BreadcrumbItem, BreadcrumbLink } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useMediaQuery } from "@/lib/use-media-query";

import { ResumePanel } from "./-common/components/resume-panel/resume-panel";
import { ResumeWorkspace } from "./-common/components/resume-workspace/resume-workspace";
import { useResumeDraft } from "./-common/use-resume-draft";
import {
    ResumeNavigationContext,
    useResumePreviewNavigation,
} from "./-common/use-resume-preview-navigation";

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
    const navigation = useResumePreviewNavigation();
    const isMd = useMediaQuery("md");
    const { form, isDirty, isSaving, saveDraft, cancelDraft } = useResumeDraft({
        resume,
        onReset: navigation.backToSection,
        onInvalid: navigation.selectEntry,
    });
    const areActionsDisabled = !isDirty || isSaving;

    return (
        <AppContainer.Root className="resume-print-root flex h-dvh flex-col overflow-hidden">
            {isMd && (
                <AppContainer.Header className="print-hide">
                    <PageHeader title="Resume">
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/">Home</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbItem>
                            <BreadcrumbLink to="/applications">Applications</BreadcrumbLink>
                        </BreadcrumbItem>
                    </PageHeader>
                </AppContainer.Header>
            )}
            <AppContainer.Main className="min-h-0 flex-1">
                {!isMd && <BackButton to="/applications" className="print-hide mt-3 ml-3" />}
                <FormProvider {...form}>
                    <Provider values={[[ResumeNavigationContext, navigation]]}>
                        <ResumeWorkspace
                            editor={
                                <div inert={isSaving} className="flex min-h-0 flex-1 flex-col">
                                    <ResumePanel />
                                </div>
                            }
                            actions={
                                <>
                                    <Button
                                        variant="secondary"
                                        className={!isMd ? "flex-1" : undefined}
                                        onPress={cancelDraft}
                                        isDisabled={areActionsDisabled}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        className={!isMd ? "flex-1" : undefined}
                                        onPress={() => void saveDraft()}
                                        isDisabled={areActionsDisabled}
                                    >
                                        {isSaving && <Spinner data-icon="inline-start" />}
                                        Save
                                    </Button>
                                </>
                            }
                        />
                    </Provider>
                </FormProvider>
            </AppContainer.Main>
        </AppContainer.Root>
    );
}
