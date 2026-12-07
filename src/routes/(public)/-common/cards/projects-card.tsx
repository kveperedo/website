import { CodeIcon } from "@phosphor-icons/react";

import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { GridList, GridListItem } from "@/components/ui/grid-list";

export const ProjectsCard = () => {
    return (
        <Card id="projects" variant="flat" className="min-w-0">
            <CardHeader variant="flat" className="gap-2">
                <CodeIcon className="size-4 text-muted-foreground" />
                <CardTitle variant="flat">Things I've built</CardTitle>
            </CardHeader>
            <GridList aria-label="Projects" className="w-full gap-0 divide-y divide-subtle">
                <GridListItem
                    id="website"
                    href="https://github.com/kveperedo/website"
                    target="_blank"
                    rel="noreferrer"
                    textValue="website"
                    className="flex cursor-pointer items-center gap-3 p-3 transition-colors hover:bg-muted/20 focus-visible:bg-muted/20"
                >
                    <div className="min-w-0">
                        <h2 className="text-sm text-foreground">website</h2>
                        <p className="text-xs text-muted-foreground">
                            My personal website and a home for tools I use every day.
                        </p>
                    </div>
                </GridListItem>
            </GridList>
        </Card>
    );
};
