import { ArrowUpRightIcon, TerminalIcon } from "@phosphor-icons/react";

import { TanstackLinkButton } from "@/components/ui/button";
import { Card, CardGroup, CardHeader, CardTitle } from "@/components/ui/card";

export const SetupCard = () => (
    <CardGroup>
        <CardHeader variant="flat" className="gap-2">
            <TerminalIcon className="size-4 text-muted-foreground" />
            <CardTitle variant="flat">My setup</CardTitle>
        </CardHeader>
        <Card variant="flat" className="flex-1 items-start gap-4 p-4">
            <p className="text-sm text-foreground">
                The tools and configuration I use to set up my machine.
            </p>
            <TanstackLinkButton to="/config" variant="outline" size="sm">
                Explore my setup <ArrowUpRightIcon />
            </TanstackLinkButton>
        </Card>
    </CardGroup>
);
