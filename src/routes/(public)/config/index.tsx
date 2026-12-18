import { ArrowLeftIcon, TerminalIcon } from "@phosphor-icons/react";
import { createFileRoute } from "@tanstack/react-router";

import { cacheControl } from "@/app/infra/cache/cache-control";
import { AppContainer } from "@/components/app-container";
import { BackButton } from "@/components/back-button";
import { TanstackLinkButton } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMediaQuery } from "@/lib/use-media-query";

import { PUBLIC_CACHE_CONTROL } from "../-common/constants";
import { SETUP_SECTIONS } from "./-common/constants";
import { ApplicationsSetup, CliToolsSetup } from "./-common/sections/mac-setup";

const META: Array<React.JSX.IntrinsicElements["meta"]> = [
    { title: "Config | Kevin Von Erich Peredo" },
    { property: "og:url", content: "https://www.kevinperedo.com/config" },
    { property: "og:type", content: "website" },
    { property: "og:title", content: "Config | Kevin Von Erich Peredo" },
    {
        property: "og:description",
        content:
            "Personal reference for setting up a new macOS machine, including apps, tools, and system preferences.",
    },
    { property: "og:image", content: "/og-image.png" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "twitter:domain", content: "kevinperedo.com" },
    { property: "twitter:url", content: "https://www.kevinperedo.com/config" },
    { name: "twitter:title", content: "Config | Kevin Von Erich Peredo" },
    {
        name: "twitter:description",
        content:
            "Personal reference for setting up a new macOS machine, including apps, tools, and system preferences.",
    },
    { name: "twitter:image", content: "/og-image.png" },
];

export const Route = createFileRoute("/(public)/config/")({
    headers: () => cacheControl(PUBLIC_CACHE_CONTROL),
    head: () => ({ meta: META }),
    component: ConfigRoute,
});

function ConfigRoute() {
    const isMd = useMediaQuery("md");

    return (
        <AppContainer.Root>
            <div className="relative mx-auto max-w-5xl px-5 pb-20 sm:px-10">
                <header>
                    <div className="border-b py-5">
                        {isMd ? (
                            <TanstackLinkButton to="/" variant="ghost">
                                <ArrowLeftIcon /> Home
                            </TanstackLinkButton>
                        ) : (
                            <BackButton to="/" />
                        )}
                    </div>
                    <div className="py-10 sm:py-14">
                        <p className="mb-4 flex items-center gap-2 text-xs font-medium tracking-[.16em] text-mint uppercase">
                            <TerminalIcon size={16} /> macOS setup
                        </p>
                        <h1 className="text-5xl font-semibold tracking-tighter sm:text-7xl">
                            Config
                            <span aria-hidden="true" className="text-primary">
                                .
                            </span>
                        </h1>
                        <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
                            My checklist for setting up a new Mac. Copy a prompt for your agent or
                            expand the commands to run them yourself.
                        </p>
                    </div>
                </header>
                <AppContainer.Main>
                    <Tabs defaultSelectedKey="cli-tools" className="flex flex-col gap-6">
                        <TabsList
                            variant="line"
                            aria-label="Setup sections"
                            className="h-11 w-full justify-start gap-6 border-b border-border"
                        >
                            {SETUP_SECTIONS.map((section) => (
                                <TabsTrigger
                                    key={section.id}
                                    id={section.id}
                                    className="flex-none px-1 text-sm after:bg-primary"
                                >
                                    {section.title}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                        <TabsContent id="cli-tools" className="flex flex-col gap-4">
                            <CliToolsSetup />
                        </TabsContent>
                        <TabsContent id="applications" className="flex flex-col gap-4">
                            <ApplicationsSetup />
                        </TabsContent>
                    </Tabs>
                </AppContainer.Main>
            </div>
        </AppContainer.Root>
    );
}
