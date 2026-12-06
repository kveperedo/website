import { AsyncLocalStorage } from "node:async_hooks";

const requestMemoStorage = new AsyncLocalStorage<Map<string, unknown>>();

export function runWithRequestContext<T>(callback: () => T): T {
    return requestMemoStorage.run(new Map(), callback);
}

/** Rejected promises can be retried; outside a request, values are not cached. */
export function cacheForRequest<T>(key: string, create: () => T): T {
    const requestMemo = requestMemoStorage.getStore();

    if (!requestMemo) {
        return create();
    }

    if (requestMemo.has(key)) {
        return requestMemo.get(key) as T;
    }

    const value = create();

    requestMemo.set(key, value);

    if (value instanceof Promise) {
        void value.catch(() => {
            if (requestMemo.get(key) === value) {
                requestMemo.delete(key);
            }
        });
    }

    return value;
}
