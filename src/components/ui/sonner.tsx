import {
    CheckCircleIcon,
    CircleNotchIcon,
    InfoIcon,
    WarningIcon,
    XCircleIcon,
} from "@phosphor-icons/react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = (props: ToasterProps) => (
    <Sonner
        theme="dark"
        position="top-right"
        className="toaster group"
        icons={{
            success: <CheckCircleIcon className="size-4 text-mint" />,
            info: <InfoIcon className="size-4 text-primary" />,
            warning: <WarningIcon className="size-4 text-warning" />,
            error: <XCircleIcon className="size-4 text-destructive" />,
            loading: <CircleNotchIcon className="size-4 animate-spin" />,
        }}
        style={
            {
                "--normal-bg": "var(--popover)",
                "--normal-text": "var(--popover-foreground)",
                "--normal-border": "var(--border)",
                "--border-radius": "var(--radius-md)",
            } as React.CSSProperties
        }
        {...props}
    />
);

export { Toaster };
