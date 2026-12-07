import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cacheAtEdge } from "./cache-at-edge.server";

const cacheMatch = vi.fn();
const cachePut = vi.fn();
const load = vi.fn();

describe("cacheAtEdge", () => {
    beforeEach(() => {
        cacheMatch.mockReset();
        cachePut.mockReset();
        load.mockReset();
        vi.stubGlobal("caches", {
            open: vi.fn(async () => ({
                match: cacheMatch,
                put: cachePut,
            })),
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("returns a valid cached value without loading", async () => {
        cacheMatch.mockResolvedValue(Response.json("cached"));

        await expect(cacheAtEdge(new Request("https://example.com/key"), 60, load)).resolves.toBe(
            "cached",
        );
        expect(load).not.toHaveBeenCalled();
    });

    it("loads and caches a value on a miss", async () => {
        cacheMatch.mockResolvedValue(undefined);
        load.mockResolvedValue("fresh");

        await expect(cacheAtEdge(new Request("https://example.com/key"), 60, load)).resolves.toBe(
            "fresh",
        );
        const cachedResponse = cachePut.mock.calls[0]?.[1] as Response;
        expect(cachePut).toHaveBeenCalledWith(expect.any(Request), expect.any(Response));
        expect(cachedResponse.headers.get("Cache-Control")).toBe("public, max-age=60");
    });

    it("loads fresh data when the cache is unavailable", async () => {
        cacheMatch.mockRejectedValue(new Error("cache unavailable"));
        load.mockResolvedValue("fresh");

        await expect(cacheAtEdge(new Request("https://example.com/key"), 60, load)).resolves.toBe(
            "fresh",
        );
    });
});
