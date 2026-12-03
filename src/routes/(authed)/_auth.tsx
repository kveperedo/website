import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { getCurrentUserFn } from "@/app/auth/auth.functions";
import { cacheControl } from "@/app/infra/cache/cache-control";
import { AppNavigation } from "@/components/app-navigation";
import { SidebarProvider } from "@/components/ui/sidebar";

export const Route = createFileRoute("/(authed)/_auth")({
    headers: () => cacheControl("no-store"),
    beforeLoad: async ({ location }) => {
        const user = await getCurrentUserFn();

        if (!user) {
            throw redirect({
                to: "/login",
                search: { from: location.href },
                headers: await cacheControl("no-store"),
            });
        }
    },
    component: RouteComponent,
});

function RouteComponent() {
    return (
        <SidebarProvider open={false} isKeyboardShortcutEnabled={false} className="print:block">
            <AppNavigation.Sidebar />
            <div className="min-w-0 flex-1">
                <Outlet />
            </div>
        </SidebarProvider>
    );
}
