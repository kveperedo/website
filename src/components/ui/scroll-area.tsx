import * as React from "react";

import { cn } from "@/lib/utils";

function ScrollArea({ className, children, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="scroll-area"
            className={cn(
                "relative [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent] overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:outline-1",
                className,
            )}
            {...props}
        >
            {children}
        </div>
    );
}

export { ScrollArea };
