const CACHE_NAME = "website-data";

export async function cacheAtEdge<T>(
    key: Request,
    ttlSeconds: number,
    load: () => Promise<T>,
): Promise<T> {
    let cache: Cache | undefined;

    try {
        cache = await caches.open(CACHE_NAME);
        const cachedResponse = await cache.match(key);
        if (cachedResponse) {
            return (await cachedResponse.json()) as T;
        }
    } catch {
        // Cache failures should not prevent loading fresh data.
    }

    const value = await load();

    if (cache) {
        try {
            await cache.put(
                key,
                Response.json(value, {
                    headers: { "Cache-Control": `public, max-age=${ttlSeconds}` },
                }),
            );
        } catch {
            // Cache failures should not discard successfully loaded data.
        }
    }

    return value;
}
