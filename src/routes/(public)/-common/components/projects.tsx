import { ArrowUpRightIcon, CodeIcon } from "@phosphor-icons/react";

import { GridList, GridListItem } from "@/components/ui/grid-list";

export function Projects() {
    return (
        <section
            id="projects"
            className="grid items-center gap-5 border-y py-8 md:grid-cols-[1fr_2fr]"
        >
            <h2 className="text-3xl font-medium tracking-tight">Things I've built</h2>
            <GridList aria-label="Projects">
                <GridListItem
                    id="website"
                    href="https://github.com/kveperedo/website"
                    target="_blank"
                    rel="noreferrer"
                    textValue="website"
                    aria-label="website"
                    className="group flex cursor-pointer items-center gap-4 py-4 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 md:px-4"
                >
                    <span className="border border-mint/25 bg-mint/10 p-3 text-mint">
                        <CodeIcon size={24} />
                    </span>
                    <div>
                        <h3 className="text-lg font-medium">Personal website</h3>
                        <p className="text-sm text-muted-foreground">
                            The source for this site and my everyday tools.
                        </p>
                    </div>
                    <ArrowUpRightIcon
                        data-direction="up-right"
                        className="ml-auto size-6 shrink-0 text-primary"
                    />
                </GridListItem>
            </GridList>
        </section>
    );
}
