import handler from "@tanstack/react-start/server-entry";

import { runWithRequestContext } from "./app/infra/request-context/request-context.server";
import { handleScheduled } from "./cloudflare/scheduler";

export default {
    fetch(...args: Parameters<typeof handler.fetch>) {
        return runWithRequestContext(() => handler.fetch(...args));
    },
    async scheduled(controller: ScheduledController) {
        await handleScheduled(controller);
    },
};
