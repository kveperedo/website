import { createFileRoute } from "@tanstack/react-router";

import { getCurrentUserFn } from "@/app/auth/auth.functions";
import { cacheControl } from "@/app/infra/cache/cache-control";
import { getRecentlyPlayedGamesFn } from "@/app/steam/steam.functions";
import { AppContainer } from "@/components/app-container";
import { TanstackLinkButton } from "@/components/ui/button";

import { PlaylistCard } from "./-common/cards/playlist-card";
import { RecentlyPlayedCard } from "./-common/cards/recently-played-card";
import { SetupCard } from "./-common/cards/setup-card";
import { Introduction } from "./-common/components/introduction";
import { LinkButtons } from "./-common/components/link-buttons";
import { Projects } from "./-common/components/projects";
import { META, PUBLIC_CACHE_CONTROL } from "./-common/constants";

export const Route = createFileRoute("/(public)/")({
    headers: () => cacheControl(PUBLIC_CACHE_CONTROL),
    head: () => ({ meta: META }),
    loader: async () => {
        const [currentUser, recentGames] = await Promise.all([
            getCurrentUserFn(),
            getRecentlyPlayedGamesFn().catch(() => null),
        ]);

        return { isUserLoggedIn: currentUser, recentGames };
    },
    component: Index,
});

function Index() {
    return (
        <AppContainer.Root>
            <div className="mx-auto max-w-6xl px-6 sm:px-10">
                <header className="flex items-center justify-between border-b py-6">
                    <span className="text-2xl font-bold tracking-tighter">
                        KP<span className="text-primary">.</span>
                    </span>
                    <LinkButtons />
                </header>
                <AppContainer.Main>
                    <Introduction />
                    <Projects />
                    <section aria-labelledby="more-heading" className="py-16">
                        <h2 id="more-heading" className="mb-7 text-3xl font-medium tracking-tight">
                            A little more me
                        </h2>
                        <div className="grid gap-4 *:transition-colors *:focus-within:border-primary/50 *:hover:border-mint/40 md:grid-cols-3">
                            <RecentlyPlayedCard />
                            <SetupCard />
                            <PlaylistCard />
                        </div>
                    </section>
                </AppContainer.Main>
                <footer className="flex items-center justify-between gap-4 border-t py-8">
                    <TanstackLinkButton to="/design-system" variant="ghost">
                        Design system
                    </TanstackLinkButton>
                    <LinkButtons />
                </footer>
            </div>
        </AppContainer.Root>
    );
}
