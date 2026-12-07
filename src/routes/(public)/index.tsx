import { createFileRoute } from "@tanstack/react-router";

import { getCurrentUserFn } from "@/app/auth/auth.functions";
import { cacheControl } from "@/app/infra/cache/cache-control";
import { getRecentlyPlayedGamesFn } from "@/app/steam/steam.functions";
import { AppContainer } from "@/components/app-container";

import { IntroductionCard } from "./-common/cards/introduction-card";
import { PlaylistCard } from "./-common/cards/playlist-card";
import { ProjectsCard } from "./-common/cards/projects-card";
import { RecentlyPlayedCard } from "./-common/cards/recently-played-card";
import { SetupCard } from "./-common/cards/setup-card";
import { LinkButtons } from "./-common/components/link-buttons";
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
            <AppContainer.Main>
                <div className="container mx-auto flex flex-col gap-4 p-4 lg:px-0">
                    <div className="flex flex-col gap-1 py-3">
                        <p className="text-xs text-muted-foreground">Home</p>
                        <h1 className="text-xl font-medium">Overview</h1>
                        <p className="text-xs text-muted-foreground">
                            A little bit about me and the things I'm building.
                        </p>
                    </div>

                    <div className="grid items-stretch gap-4 lg:grid-cols-2">
                        <IntroductionCard />
                        <ProjectsCard />
                    </div>

                    <section aria-labelledby="more-heading" className="flex flex-col gap-3">
                        <div className="flex flex-col gap-1 py-3">
                            <h2 id="more-heading" className="text-xl font-medium">
                                A little more me
                            </h2>
                            <p className="text-xs text-muted-foreground">Beyond the code</p>
                        </div>
                        <div className="grid gap-4 md:grid-cols-3">
                            <RecentlyPlayedCard />
                            <SetupCard />
                            <PlaylistCard />
                        </div>
                    </section>
                    <footer className="flex items-center justify-between gap-4 border-t border-subtle py-4">
                        <p className="text-xs text-muted-foreground">
                            Find me online or say hello.
                        </p>
                        <LinkButtons />
                    </footer>
                </div>
            </AppContainer.Main>
        </AppContainer.Root>
    );
}
