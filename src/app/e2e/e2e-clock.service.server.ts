import { getCookie, setCookie } from "@tanstack/react-start/server";
import { env } from "cloudflare:workers";
import { getIronSession } from "iron-session";

import { getCurrentUser } from "@/app/auth/auth.service.server";
import { requireEnv } from "@/lib/env";

const CLOCK_TTL = 60 * 60;
const CLOCK_COOKIE_NAME = "e2e-clock-v1";

const getClockSession = () =>
    getIronSession<{ instant?: string }>(
        { read: getCookie, write: setCookie },
        {
            cookieName: CLOCK_COOKIE_NAME,
            password: requireEnv("SESSION_SECRET"),
            ttl: CLOCK_TTL,
            cookieOptions: { httpOnly: true, secure: true, sameSite: "lax", path: "/" },
        },
    );

export async function getE2EClockTime() {
    if (!env.E2E_PASSWORD || !getCookie(CLOCK_COOKIE_NAME)) {
        return null;
    }

    if (!(await getCurrentUser())) {
        return null;
    }

    const { instant } = await getClockSession();
    if (!instant) {
        return null;
    }
    const fixedTime = new Date(instant);
    return Number.isNaN(fixedTime.getTime()) ? null : fixedTime;
}

export async function setE2EClock(instant: string | null) {
    const clock = await getClockSession();
    if (instant === null) {
        clock.destroy();
        return;
    }
    clock.instant = instant;
    await clock.save();
}
