import { afterEach, describe, expect, it, vi } from "vitest";

import { getE2EClockTime } from "@/app/e2e/e2e-clock.service.server";

import { getRequestTime } from "./request-clock.server";

vi.mock("@/app/e2e/e2e-clock.service.server", () => ({
    getE2EClockTime: vi.fn(),
}));

afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
});

describe("getRequestTime", () => {
    it("uses the E2E request time when present", async () => {
        const fixedTime = new Date("2026-11-15T04:00:00Z");
        vi.mocked(getE2EClockTime).mockResolvedValue(fixedTime);

        expect(await getRequestTime()).toEqual(fixedTime);
    });

    it("uses the system time without an override", async () => {
        const systemTime = new Date("2026-11-30T04:00:00Z");
        vi.useFakeTimers();
        vi.setSystemTime(systemTime);
        vi.mocked(getE2EClockTime).mockResolvedValue(null);

        expect(await getRequestTime()).toEqual(systemTime);
    });
});
