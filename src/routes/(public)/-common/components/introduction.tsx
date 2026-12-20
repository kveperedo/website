import {
    ArrowUpRightIcon,
    BriefcaseIcon,
    EnvelopeSimpleIcon,
    MoneyIcon,
} from "@phosphor-icons/react";
import { getRouteApi } from "@tanstack/react-router";

import { LinkButton, TanstackLinkButton } from "@/components/ui/button";

const routeApi = getRouteApi("/(public)/");

export function Introduction() {
    const { isUserLoggedIn } = routeApi.useLoaderData();

    return (
        <section id="intro" className="py-16 text-center md:py-24">
            <div className="flex flex-col items-center">
                <span className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-mint uppercase">
                    <span aria-hidden="true" className="h-px w-8 origin-right bg-current" />
                    Software engineer
                    <span aria-hidden="true" className="h-px w-8 origin-left bg-current" />
                </span>
                <h1 className="my-6 text-[clamp(2.5rem,12vw,5.75rem)] leading-[0.99] font-semibold tracking-[-0.065em] text-balance md:text-[min(8.3vw,5.75rem)]">
                    Kevin Von Erich Peredo<span className="text-primary">.</span>
                </h1>
                <p className="max-w-xl text-base leading-relaxed text-body lg:text-lg">
                    I'm a software engineer at{" "}
                    <LinkButton
                        variant="link"
                        href="https://www.lexagle.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="inline h-auto border-0 p-0 text-[length:inherit]"
                    >
                        Lexagle
                    </LinkButton>
                    , based in the Philippines. I build web apps and tools for work and everyday
                    life.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <LinkButton
                        size="xl"
                        className="px-4"
                        href="/resume.pdf"
                        target="_blank"
                        rel="noreferrer"
                    >
                        View resume
                        <ArrowUpRightIcon className="motion-safe:transition-[translate] motion-safe:duration-180 motion-safe:ease-out motion-safe:group-hover/button:[translate:1px_-1px] motion-safe:group-focus-visible/button:[translate:1px_-1px]" />
                    </LinkButton>
                    <LinkButton
                        size="xl"
                        className="px-4"
                        variant="secondary"
                        href="mailto:contact@kevinperedo.com"
                    >
                        <EnvelopeSimpleIcon /> Get in touch
                    </LinkButton>
                </div>
                {isUserLoggedIn && (
                    <div className="mt-4 flex gap-1">
                        <TanstackLinkButton to="/applications" variant="ghost">
                            <BriefcaseIcon /> Applications
                        </TanstackLinkButton>
                        <TanstackLinkButton to="/finances" variant="ghost">
                            <MoneyIcon /> Finances
                        </TanstackLinkButton>
                    </div>
                )}
            </div>
        </section>
    );
}
