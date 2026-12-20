import { QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { PageError, PageNotFound } from "./components/page-state";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
    const queryClient = new QueryClient();
    const router = createTanStackRouter({
        routeTree,
        defaultErrorComponent: PageError,
        defaultNotFoundComponent: PageNotFound,
        scrollRestoration: true,
        defaultPreload: "intent",
        defaultPreloadStaleTime: 0,
    });

    setupRouterSsrQueryIntegration({ router, queryClient });

    return router;
}

declare module "@tanstack/react-router" {
    // oxlint-disable-next-line typescript/consistent-type-definitions
    interface Register {
        router: ReturnType<typeof getRouter>;
    }
}
