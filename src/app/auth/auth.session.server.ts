import { getCookie, setCookie } from "@tanstack/react-start/server";
import { getIronSession } from "iron-session";

import { cacheForRequest } from "@/app/infra/request-context/request-context.server";
import { requireEnv } from "@/lib/env";

import type { SessionData } from "./auth.types";

declare const __LOCAL_DEV_SERVER__: boolean;

const SESSION_TTL_SECONDS = 15 * 24 * 60 * 60; // 15 days
const MIN_SECRET_LENGTH = 32;

const getSessionSecret = () => {
    const secret = requireEnv("SESSION_SECRET");

    // iron-session derives an AES key from this value and rejects anything shorter.
    if (secret.length < MIN_SECRET_LENGTH) {
        throw new Error(`SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
    }

    return secret;
};

const loadAppSession = () =>
    getIronSession<SessionData>(
        { read: getCookie, write: setCookie },
        {
            // Renaming signs every live session out; bump the suffix to rotate.
            cookieName: "app-session-v1",
            password: getSessionSecret(),
            ttl: SESSION_TTL_SECONDS,
            cookieOptions: {
                httpOnly: true,
                path: "/",
                sameSite: "lax",
                // The build-time guard keeps deployed previews secure.
                secure: !__LOCAL_DEV_SERVER__,
            },
        },
    );

export const getAppSession = async () => cacheForRequest("app-session", loadAppSession);
