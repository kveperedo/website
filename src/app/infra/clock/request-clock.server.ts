import { getE2EClockTime } from "@/app/e2e/e2e-clock.service.server";
import { cacheForRequest } from "@/app/infra/request-context/request-context.server";

export async function getRequestTime() {
    const requestTimeMs = await cacheForRequest("request-time", async () =>
        ((await getE2EClockTime()) ?? new Date()).getTime(),
    );

    return new Date(requestTimeMs);
}
