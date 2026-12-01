import { getE2EClockTime } from "@/app/e2e/e2e-clock.service.server";

export async function getRequestTime() {
    return (await getE2EClockTime()) ?? new Date();
}
