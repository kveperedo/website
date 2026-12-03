import type { ComponentProps, PropsWithChildren } from "react";

import { AppContainer } from "@/components/app-container";
import { AppNavigation } from "@/components/app-navigation";
import { TanstackLinkButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type MobileBarRootProps = PropsWithChildren<{
    "aria-label": string;
    className?: string;
    navClassName?: string;
}>;

type MobileBarNavigationItemProps = Omit<
    ComponentProps<typeof TanstackLinkButton>,
    "className" | "size" | "variant"
> & {
    className?: string;
};

type MobileBarMainActionProps = PropsWithChildren<{
    className?: string;
}>;

const Root = ({ children, className, navClassName, ...props }: MobileBarRootProps) => (
    <AppContainer.Footer
        className={cn(
            "right-auto left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 md:right-6 md:bottom-6 md:left-auto md:w-80 md:translate-x-0 md:border-0 md:bg-transparent md:shadow-none md:backdrop-blur-none",
            "sm:right-auto sm:bottom-[calc(1.5rem+env(safe-area-inset-bottom))] sm:left-1/2 sm:border sm:pb-0 sm:shadow-xl",
            className,
        )}
    >
        <nav className={cn("flex items-center justify-center", navClassName)} {...props}>
            {children}
        </nav>
    </AppContainer.Footer>
);

const NavigationMenu = () => <AppNavigation.Menu />;

const NavigationItem = ({ children, className, ...props }: MobileBarNavigationItemProps) => (
    <TanstackLinkButton
        variant="ghost"
        size="icon"
        className={cn(
            "size-12 border-y-2 border-t-0 border-transparent p-0 text-muted-foreground hover:text-foreground active:not-aria-[haspopup]:translate-y-0 aria-[current=page]:border-b-primary aria-[current=page]:text-foreground",
            className,
        )}
        {...props}
    >
        {children}
    </TanstackLinkButton>
);

const MainAction = ({ children, className }: MobileBarMainActionProps) => (
    <div className={cn("flex shrink-0 items-center justify-center", className)}>{children}</div>
);

export const MobileBar = { Root, NavigationMenu, NavigationItem, MainAction };
