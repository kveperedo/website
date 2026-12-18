import { SpinnerGapIcon } from "@phosphor-icons/react";

import { cn } from "@/lib/utils";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
    return (
        <SpinnerGapIcon
            data-slot="spinner"
            role="status"
            aria-label="Loading"
            className={cn("size-4 motion-safe:animate-spin motion-reduce:opacity-70", className)}
            {...props}
        />
    );
}

export { Spinner };
