import { env } from "cloudflare:workers";
import { z } from "zod";

import { cacheAtEdge } from "@/app/infra/cache/cache-at-edge.server";

const STEAM_ID = "76561198074087958";
const RECENT_GAMES_LIMIT = 3;
const STEAM_GAMES_CACHE_TTL_SECONDS = 15 * 60;
const STEAM_GAMES_CACHE_KEY = new Request(
    "https://kevinperedo.com/__internal-cache/steam/recent-games/v1",
);

const SteamGameSchema = z.object({
    appid: z.number().int().positive(),
    name: z.string().min(1),
    playtime_forever: z.number().int().nonnegative(),
    rtime_last_played: z.number().int().positive(),
    img_icon_url: z
        .string()
        .regex(/^[a-f0-9]{40}$/)
        .optional()
        .or(z.literal("")),
});

const SteamResponseSchema = z.object({
    response: z.object({ games: z.array(z.unknown()).optional() }),
});

export async function getRecentlyPlayedGames() {
    if (!env.STEAM_API_KEY) {
        return null;
    }

    const url = new URL("https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/");
    url.searchParams.set("key", env.STEAM_API_KEY);
    url.searchParams.set("steamid", STEAM_ID);
    url.searchParams.set("include_appinfo", "1");
    url.searchParams.set("include_played_free_games", "1");

    try {
        return await cacheAtEdge(STEAM_GAMES_CACHE_KEY, STEAM_GAMES_CACHE_TTL_SECONDS, async () => {
            const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
            if (!response.ok) {
                throw new Error("Steam API request failed");
            }

            const result = SteamResponseSchema.safeParse(await response.json());
            if (!result.success) {
                throw new Error("Steam API returned an invalid response");
            }

            const games = (result.data.response.games ?? []).flatMap((entry) => {
                const game = SteamGameSchema.safeParse(entry);
                return game.success ? [game.data] : [];
            });

            return games
                .sort((a, b) => b.rtime_last_played - a.rtime_last_played)
                .slice(0, RECENT_GAMES_LIMIT)
                .map((game) => ({
                    id: game.appid,
                    name: game.name,
                    playtimeMinutes: game.playtime_forever,
                    icon: game.img_icon_url
                        ? `https://media.steampowered.com/steamcommunity/public/images/apps/${game.appid}/${game.img_icon_url}.jpg`
                        : null,
                }));
        });
    } catch {
        return null;
    }
}
