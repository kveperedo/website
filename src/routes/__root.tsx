import onestLatinFontUrl from "@fontsource-variable/onest/files/onest-latin-wght-normal.woff2?url";
import { TanStackDevtools } from "@tanstack/react-devtools";
import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import { useEffect } from "react";

import { Background } from "../components/background";
import { RouteProgress } from "../components/route-progress";
import { Toaster } from "../components/ui/sonner";
import { useMediaQuery } from "../lib/use-media-query";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
    head: () => ({
        meta: [
            {
                charSet: "utf-8",
            },
            {
                name: "viewport",
                content: "width=device-width, initial-scale=1",
            },
            {
                title: "Kevin Von Erich Peredo",
            },
        ],
        links: [
            {
                rel: "preload",
                href: onestLatinFontUrl,
                as: "font",
                type: "font/woff2",
                crossOrigin: "anonymous",
            },
            {
                rel: "stylesheet",
                href: appCss,
            },
            {
                rel: "icon",
                type: "image/svg+xml",
                href: "/favicon.svg",
            },
        ],
    }),
    shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
    const isMd = useMediaQuery("md");

    useEffect(() => {
        document.documentElement.dataset.hydrated = "true";
    }, []);

    return (
        <html
            lang="en"
            suppressHydrationWarning
            className="dark scroll-smooth bg-background text-foreground selection:bg-primary/30 selection:text-primary-foreground"
        >
            <head>
                <HeadContent />
            </head>
            <body className="isolate wrap-anywhere antialiased">
                <RouteProgress />
                <Background />
                {children}
                <Toaster />
                {isMd && (
                    <TanStackDevtools
                        config={{
                            position: "middle-left",
                        }}
                        plugins={[
                            {
                                name: "Tanstack Router",
                                render: <TanStackRouterDevtoolsPanel />,
                            },
                        ]}
                    />
                )}
                <Scripts />
            </body>
        </html>
    );
}
