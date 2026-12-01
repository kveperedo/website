import { Provider } from "react-aria-components";
import { FormProvider } from "react-hook-form";

import type { ResumeContent } from "@/app/resume/resume.schema";

import { AppContainer } from "@/components/app-container";
import { AppHeader } from "@/components/app-header";
import { BreadcrumbItem, BreadcrumbPage, TanstackBreadcrumbLink } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

import { useResumeDraft } from "../../use-resume-draft";
import {
    ResumeNavigationContext,
    useResumePreviewNavigation,
} from "../../use-resume-preview-navigation";
import { ResumePanel } from "../resume-panel/resume-panel";
import { ResumeWorkspace } from "../resume-workspace/resume-workspace";

export const ResumeEditor = ({ resume }: { resume: ResumeContent }) => {
    const navigation = useResumePreviewNavigation();
    const { form, isDirty, isSaving, saveDraft, cancelDraft } = useResumeDraft({
        resume,
        onReset: navigation.backToSection,
        onInvalid: navigation.selectEntry,
    });
    const areActionsDisabled = !isDirty || isSaving;

    return (
        <AppContainer
            classNames={{
                root: "resume-print-root flex h-dvh flex-col overflow-hidden",
                main: "min-h-0 flex-1",
                header: "print-hide",
            }}
            header={
                <AppHeader>
                    <BreadcrumbItem>
                        <TanstackBreadcrumbLink to="/">Home</TanstackBreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbItem>
                        <TanstackBreadcrumbLink to="/applications">
                            Applications
                        </TanstackBreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbItem>
                        <BreadcrumbPage>Resume</BreadcrumbPage>
                    </BreadcrumbItem>
                </AppHeader>
            }
        >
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
                                    onPress={cancelDraft}
                                    isDisabled={areActionsDisabled}
                                >
                                    Cancel
                                </Button>
                                <Button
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
        </AppContainer>
    );
};
