import { GameControllerIcon } from "@phosphor-icons/react";

import { Card, CardGroup, CardHeader, CardTitle } from "@/components/ui/card";
import { GridList, GridListItem } from "@/components/ui/grid-list";

import { Route } from "../../index";

export const RecentlyPlayedCard = () => {
    const { recentGames } = Route.useLoaderData();

    return (
        <CardGroup>
            <CardHeader variant="flat" className="gap-2">
                <GameControllerIcon className="size-4 text-muted-foreground" />
                <CardTitle variant="flat">Recently played</CardTitle>
            </CardHeader>
            <Card variant="flat" className="flex-1">
                {recentGames?.length ? (
                    <GridList
                        aria-label="Recently played games"
                        className="w-full gap-0 divide-y divide-subtle text-sm"
                    >
                        {recentGames.map((game) => (
                            <GridListItem
                                key={game.id}
                                id={game.id}
                                href={`https://store.steampowered.com/app/${game.id}/`}
                                target="_blank"
                                rel="noreferrer"
                                textValue={`${game.name}, ${(game.playtimeMinutes / 60).toFixed(1)} hours total`}
                                className="flex cursor-pointer items-center gap-3 p-3 transition-colors hover:bg-muted/20 focus-visible:bg-muted/20"
                            >
                                <img
                                    src={`https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${game.id}/capsule_184x69.jpg`}
                                    alt=""
                                    width={80}
                                    height={30}
                                    className="h-[30px] w-20 shrink-0 bg-muted object-contain"
                                    loading="lazy"
                                    onError={(event) => {
                                        const image = event.currentTarget;
                                        if (game.icon && !image.dataset.fallback) {
                                            image.dataset.fallback = "true";
                                            image.src = game.icon;
                                        } else {
                                            image.style.visibility = "hidden";
                                        }
                                    }}
                                />
                                <div className="min-w-0">
                                    <p className="text-sm text-foreground">{game.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        <span className="font-mono">
                                            {(game.playtimeMinutes / 60).toFixed(1)}
                                        </span>{" "}
                                        hrs total
                                    </p>
                                </div>
                            </GridListItem>
                        ))}
                    </GridList>
                ) : (
                    <p className="p-4 text-xs text-muted-foreground">
                        Recent Steam activity is unavailable or there are no games with a
                        last-played date.
                    </p>
                )}
            </Card>
        </CardGroup>
    );
};
