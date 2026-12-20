"use client";

import type { PropsWithChildren } from "react";

import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

type AppContainerProps = PropsWithChildren<{
    className?: string;
}>;

const Root = ({ children, className }: AppContainerProps) => (
    <div
        className={cn(
            "relative min-h-dvh has-[>[data-app-footer]]:pb-[calc(5rem+env(safe-area-inset-bottom))] sm:has-[>[data-app-footer]]:pb-[calc(4rem+env(safe-area-inset-bottom))] md:has-[>[data-app-footer]]:pb-0",
            className,
        )}
    >
        {children}
    </div>
);

const Header = ({ children, className }: AppContainerProps) => {
    const isMd = useMediaQuery("md", { defaultMatches: true });
    if (!isMd) {
        return null;
    }

    return (
        <header
            className={cn(
                "sticky top-0 z-30 flex min-h-15 shrink-0 items-center border-b bg-card/90 px-4 py-2 backdrop-blur-md max-md:hidden",
                className,
            )}
        >
            <div className="container mx-auto flex flex-col">{children}</div>
        </header>
    );
};

const Main = ({ children, className }: AppContainerProps) => (
    <main className={cn("flex flex-col", className)}>{children}</main>
);

const Footer = ({ children, className }: AppContainerProps) => (
    <footer
        data-app-footer
        className={cn(
            "fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 rounded-md border border-border-strong bg-popover/95 shadow-xl backdrop-blur-md sm:inset-x-0 sm:bottom-0 sm:block sm:rounded-none sm:border-0 sm:border-t sm:border-border sm:pb-[env(safe-area-inset-bottom)] sm:shadow-none",
            className,
        )}
    >
        {children}
    </footer>
);

export const AppContainer = { Root, Header, Main, Footer };
