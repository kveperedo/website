import { ArrowLeftIcon, ArrowClockwiseIcon } from "@phosphor-icons/react";
import { useRouter } from "@tanstack/react-router";

import { Button, TanstackLinkButton } from "@/components/ui/button";

type PageMessageProps = {
    title: string;
    description: string;
    retry?: () => void;
};

function PageMessage({ title, description, retry }: PageMessageProps) {
    return (
        <main className="grid min-h-dvh place-items-center p-6">
            <div className="flex max-w-md flex-col items-start gap-5">
                {retry ? (
                    <span className="text-sm text-destructive">Page error</span>
                ) : (
                    <span className="font-mono text-mint">404</span>
                )}
                <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
                <p className="leading-relaxed text-muted-foreground">{description}</p>
                <div className="flex flex-wrap gap-3">
                    {retry && (
                        <Button onPress={retry}>
                            <ArrowClockwiseIcon data-icon="inline-start" />
                            Try again
                        </Button>
                    )}
                    <TanstackLinkButton to="/" variant={retry ? "secondary" : "default"}>
                        <ArrowLeftIcon data-icon="inline-start" /> Back home
                    </TanstackLinkButton>
                </div>
            </div>
        </main>
    );
}

export function PageNotFound() {
    return (
        <PageMessage
            title="Page not found"
            description="Check the address or return to the homepage."
        />
    );
}

export function PageError() {
    const router = useRouter();
    return (
        <PageMessage
            title="Couldn't load this page"
            description="Try again in a moment. If the problem continues, return to the homepage."
            retry={() => void router.invalidate()}
        />
    );
}
