import { describe, expect, it, vi } from "vitest";

import { cacheForRequest, runWithRequestContext } from "./request-context.server";

describe("cacheForRequest", () => {
    it("creates the value once per request, including concurrent calls", async () => {
        const createValue = vi.fn(async () => "value");

        await runWithRequestContext(async () => {
            const results = await Promise.all([
                cacheForRequest("key", createValue),
                cacheForRequest("key", createValue),
                cacheForRequest("key", createValue),
            ]);

            expect(results).toEqual(["value", "value", "value"]);
        });

        expect(createValue).toHaveBeenCalledTimes(1);
    });

    it("creates a fresh value for each request", async () => {
        const createValue = vi.fn(async () => "value");

        await runWithRequestContext(() => cacheForRequest("key", createValue));
        await runWithRequestContext(() => cacheForRequest("key", createValue));

        expect(createValue).toHaveBeenCalledTimes(2);
    });

    it("isolates cached values between overlapping requests", async () => {
        let releaseRequests!: () => void;
        const bothRequestsStarted = new Promise<void>((resolve) => {
            releaseRequests = resolve;
        });
        let startedRequests = 0;

        const runRequest = (value: string) =>
            runWithRequestContext(async () => {
                const cachedValue = cacheForRequest("key", () => ({ value }));

                startedRequests += 1;
                if (startedRequests === 2) {
                    releaseRequests();
                }
                await bothRequestsStarted;

                expect(cacheForRequest("key", () => ({ value: "unexpected" }))).toBe(cachedValue);
                return cachedValue;
            });

        const [firstValue, secondValue] = await Promise.all([
            runRequest("first"),
            runRequest("second"),
        ]);

        expect(firstValue).toEqual({ value: "first" });
        expect(secondValue).toEqual({ value: "second" });
        expect(firstValue).not.toBe(secondValue);
    });

    it("memoizes different keys independently within a request", async () => {
        await runWithRequestContext(async () => {
            await expect(cacheForRequest("first-key", async () => "first")).resolves.toBe("first");
            await expect(cacheForRequest("second-key", async () => "second")).resolves.toBe(
                "second",
            );
            await expect(cacheForRequest("first-key", async () => "replacement")).resolves.toBe(
                "first",
            );
        });
    });

    it("retries within a request after a rejected value", async () => {
        const createValue = vi
            .fn()
            .mockRejectedValueOnce(new Error("failed"))
            .mockResolvedValueOnce("recovered");

        await runWithRequestContext(async () => {
            await expect(cacheForRequest("key", createValue)).rejects.toThrow("failed");
            await expect(cacheForRequest("key", createValue)).resolves.toBe("recovered");
        });

        expect(createValue).toHaveBeenCalledTimes(2);
    });

    it("creates the synchronous value once per request", () => {
        const createValue = vi.fn(() => "value");

        runWithRequestContext(() => {
            expect(cacheForRequest("key", createValue)).toBe("value");
            expect(cacheForRequest("key", createValue)).toBe("value");
        });
        runWithRequestContext(() => {
            expect(cacheForRequest("key", createValue)).toBe("value");
        });

        expect(createValue).toHaveBeenCalledTimes(2);
    });

    it("creates a fresh value on every call without a request context", async () => {
        const createValue = vi.fn(async () => "value");

        await cacheForRequest("key", createValue);
        await cacheForRequest("key", createValue);

        expect(createValue).toHaveBeenCalledTimes(2);
    });
});
