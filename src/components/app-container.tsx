"use client";

import type { PropsWithChildren } from "react";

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

const Header = ({ children, className }: AppContainerProps) => (
    <header
        className={cn(
            "sticky top-0 z-30 flex h-15 items-center border-b border-border bg-background/85 p-4 backdrop-blur",
            className,
        )}
    >
        <div className="container mx-auto flex flex-col">{children}</div>
    </header>
);

const Main = ({ children, className }: AppContainerProps) => (
    <main className={cn("flex flex-col", className)}>{children}</main>
);

const Footer = ({ children, className }: AppContainerProps) => (
    <footer
        data-app-footer
        className={cn(
            "fixed inset-x-6 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 rounded-none border border-border bg-background/90 shadow-xl backdrop-blur sm:inset-x-0 sm:bottom-0 sm:block sm:border-0 sm:border-t sm:pb-[env(safe-area-inset-bottom)] sm:shadow-none",
            className,
        )}
    >
        {children}
    </footer>
);

export const AppContainer = { Root, Header, Main, Footer };
