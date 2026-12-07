import { BriefcaseIcon, MoneyIcon } from "@phosphor-icons/react";
import { getRouteApi } from "@tanstack/react-router";

import { Badge } from "@/components/ui/badge";
import { LinkButton, TanstackLinkButton } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

import { LinkButtons } from "../components/link-buttons";

const routeApi = getRouteApi("/(public)/");

export const IntroductionCard = () => {
    const { isUserLoggedIn } = routeApi.useLoaderData();

    return (
        <Card id="intro" variant="flat" className="min-w-0">
            <CardHeader variant="flat">
                <CardTitle variant="flat">About this space</CardTitle>
            </CardHeader>
            <div className="flex flex-col items-start gap-5 p-3">
                <div className="space-y-2">
                    <h2 className="text-2xl font-medium tracking-tight sm:text-3xl">
                        Hey, I'm Kevin Von Erich Peredo.
                    </h2>
                    <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                        I'm a software engineer at{" "}
                        <Badge
                            variant="secondary"
                            className="mx-1 px-1 align-top"
                            render={(props) => (
                                <a
                                    {...props}
                                    href="https://www.lexagle.com/"
                                    target="_blank"
                                    rel="noreferrer"
                                />
                            )}
                        >
                            <img
                                src="https://cdn.prod.website-files.com/61d7de73eec437f52da6d699/63646be929c59ce71cc738e0_lexagle-logo-mark.svg"
                                alt=""
                                aria-hidden="true"
                                className="size-3 shrink-0 object-contain opacity-60"
                            />
                            Lexagle
                        </Badge>
                        , based in the Philippines. I build web applications and enjoy creating
                        useful tools for work and everyday life.
                    </p>
                </div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                    <LinkButton
                        href="/resume.pdf"
                        variant="outline"
                        target="_blank"
                        rel="noreferrer"
                    >
                        View resume
                    </LinkButton>
                    <LinkButtons />
                </div>
                {isUserLoggedIn && (
                    <div className="flex flex-wrap gap-1 border-t border-subtle pt-3">
                        <TanstackLinkButton to="/applications" variant="ghost" size="sm">
                            <BriefcaseIcon /> Applications
                        </TanstackLinkButton>
                        <TanstackLinkButton to="/finances" variant="ghost" size="sm">
                            <MoneyIcon /> Finances
                        </TanstackLinkButton>
                    </div>
                )}
            </div>
        </Card>
    );
};
