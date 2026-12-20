import { useId } from "react";

import { LinkButton } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

type SetupRootProps = {
    id?: string;
    title: string;
    children?: React.ReactNode;
};

const SetupRoot = ({ id, title, children }: SetupRootProps) => {
    return (
        <section
            id={id}
            aria-label={title}
            className="flex min-w-0 flex-col gap-4 *:rounded-md *:border *:bg-card *:p-4 sm:*:p-6"
        >
            {children}
        </section>
    );
};

type SetupLinkProps = Pick<
    React.ComponentProps<typeof LinkButton>,
    "href" | "children" | "download"
>;

const SetupLink = ({ href, children, ...props }: SetupLinkProps) => {
    return (
        <LinkButton
            href={href}
            target="_blank"
            rel="noreferrer"
            variant="link"
            className="inline h-auto border-0 p-0 text-sm whitespace-normal"
            {...props}
        >
            {children ?? href}
        </LinkButton>
    );
};

type SetupItemProps = {
    label: React.ReactNode;
    children?: React.ReactNode;
};

const SetupItem = ({ label, children }: SetupItemProps) => {
    const labelId = useId();

    return (
        <div className="flex min-w-0 items-start gap-3">
            <Checkbox aria-labelledby={labelId} className="mt-1" />
            <div className="min-w-0 flex-1">
                <span id={labelId} className="text-base leading-6 font-medium text-foreground">
                    {label}
                </span>
                {children && <div className="mt-3 flex flex-col gap-3">{children}</div>}
            </div>
        </div>
    );
};

const SetupDash = () => {
    return <span className="text-muted-foreground">{" — "}</span>;
};

export const Setup = {
    Root: SetupRoot,
    Item: SetupItem,
    Link: SetupLink,
    Dash: SetupDash,
};
