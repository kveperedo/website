import { createServerFn } from "@tanstack/react-start";

import { createRateLimitMiddleware } from "../infra/rate-limit/rate-limit.middleware";
import { getRecentlyPlayedGames } from "./steam.service.server";

export const getRecentlyPlayedGamesFn = createServerFn()
    .middleware([createRateLimitMiddleware({ keyPrefix: "steam-games" })])
    .handler(getRecentlyPlayedGames);
