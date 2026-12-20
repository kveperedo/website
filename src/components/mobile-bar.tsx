import type { ComponentProps, PropsWithChildren } from "react";

import { createLink } from "@tanstack/react-router";

import { AppNavigation } from "@/components/app-navigation";
import { Button, LinkButton, TanstackLinkButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type MobileBarRootProps = PropsWithChildren<{
    "aria-label": string;
}>;

type MobileBarNavigationItemProps = Omit<
    ComponentProps<typeof TanstackLinkButton>,
    "className" | "size" | "variant"
> & {
    className?: string;
};

const buttonClassName = "size-12 rounded-none border-0 focus-visible:ring-inset";
const mainActionClassName = cn(
    buttonClassName,
    "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
);

const Root = ({ children, ...props }: MobileBarRootProps) => (
    <footer
        data-app-footer
        className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-30 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 rounded-md bg-popover shadow-xl ring-1 ring-border-strong md:hidden"
    >
        <nav
            className="flex items-center justify-center overflow-hidden rounded-[inherit]"
            {...props}
        >
            {children}
        </nav>
    </footer>
);

const NavigationMenu = () => <AppNavigation.Menu className={buttonClassName} />;

const NavigationItem = ({ children, className, ...props }: MobileBarNavigationItemProps) => (
    <TanstackLinkButton
        variant="ghost"
        size="icon"
        className={cn(
            buttonClassName,
            "relative p-0 text-muted-foreground hover:text-foreground aria-[current=page]:text-primary aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:bottom-0 aria-[current=page]:after:border-b-2 aria-[current=page]:after:border-primary aria-[current=page]:hover:bg-transparent aria-[current=page]:hover:text-primary",
            className,
        )}
        {...props}
    >
        {children}
    </TanstackLinkButton>
);

type MainActionButtonProps = Omit<ComponentProps<typeof Button>, "className" | "size" | "variant">;

const MainActionButton = (props: MainActionButtonProps) => (
    <Button variant="ghost" size="icon" className={mainActionClassName} {...props} />
);

type MainActionLinkButtonProps = Omit<
    ComponentProps<typeof LinkButton>,
    "className" | "size" | "variant"
>;

const MainActionLinkButton = createLink((props: MainActionLinkButtonProps) => (
    <LinkButton variant="ghost" size="icon" className={mainActionClassName} {...props} />
));

export const MobileBar = {
    Root,
    NavigationMenu,
    NavigationItem,
    MainActionButton,
    MainActionLinkButton,
};
