import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/app/auth/auth.service.server";

import { getE2EClockTime, setE2EClock } from "./e2e-clock.service.server";

const { cookies, secrets, workerEnv } = vi.hoisted(() => ({
    cookies: {} as Record<string, string>,
    secrets: {} as Record<string, string>,
    workerEnv: {} as Record<string, string | undefined>,
}));

vi.mock("cloudflare:workers", () => ({
    env: workerEnv,
}));

vi.mock("@tanstack/react-start/server", () => ({
    getCookie: (name: string) => cookies[name],
    setCookie: (name: string, value: string) => {
        cookies[name] = value;
    },
}));

vi.mock("@/lib/env", () => ({
    requireEnv: (name: string) => {
        const value = secrets[name];

        if (!value) {
            throw new Error(`Missing required environment variable: ${name}`);
        }

        return value;
    },
}));

vi.mock("@/app/auth/auth.service.server", () => ({
    getCurrentUser: vi.fn(),
}));

const CLOCK_COOKIE = "e2e-clock-v1";

describe("getE2EClockTime", () => {
    beforeEach(() => {
        for (const key of Object.keys(cookies)) {
            delete cookies[key];
        }

        vi.resetAllMocks();
        secrets.SESSION_SECRET = "s".repeat(32);
        workerEnv.E2E_PASSWORD = "e2e-secret";
    });

    it("returns null without checking the user when no clock cookie is present", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue(true);

        expect(await getE2EClockTime()).toBeNull();
        expect(getCurrentUser).not.toHaveBeenCalled();
    });

    it("returns null without checking the user when E2E is disabled", async () => {
        workerEnv.E2E_PASSWORD = undefined;
        cookies[CLOCK_COOKIE] = "sealed-clock";
        vi.mocked(getCurrentUser).mockResolvedValue(true);

        expect(await getE2EClockTime()).toBeNull();
        expect(getCurrentUser).not.toHaveBeenCalled();
    });

    it("returns null for a logged-out request even with a clock cookie", async () => {
        cookies[CLOCK_COOKIE] = "sealed-clock";
        vi.mocked(getCurrentUser).mockResolvedValue(false);

        expect(await getE2EClockTime()).toBeNull();
        expect(getCurrentUser).toHaveBeenCalledTimes(1);
    });

    it("returns the stored instant for a logged-in request", async () => {
        await setE2EClock("2026-11-15T04:00:00.000Z");
        vi.mocked(getCurrentUser).mockResolvedValue(true);

        expect(await getE2EClockTime()).toEqual(new Date("2026-11-15T04:00:00.000Z"));
    });
});
