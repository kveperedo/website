import * as React from "react";
import { composeRenderProps, TextArea as TextareaPrimitive } from "react-aria-components";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<typeof TextareaPrimitive>) {
    return (
        <TextareaPrimitive
            data-slot="textarea"
            className={composeRenderProps(className, (className) =>
                cn(
                    "flex field-sizing-content min-h-16 w-full rounded-sm border border-border-strong bg-input px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/70 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 md:text-sm",
                    className,
                ),
            )}
            {...props}
        />
    );
}

export { Textarea };
