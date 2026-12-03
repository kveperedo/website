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
            success: <CheckCircleIcon className="size-4" />,
            info: <InfoIcon className="size-4" />,
            warning: <WarningIcon className="size-4" />,
            error: <XCircleIcon className="size-4" />,
            loading: <CircleNotchIcon className="size-4 animate-spin" />,
        }}
        style={
            {
                "--normal-bg": "var(--popover)",
                "--normal-text": "var(--popover-foreground)",
                "--normal-border": "var(--border)",
                "--border-radius": "0px",
            } as React.CSSProperties
        }
        {...props}
    />
);

export { Toaster };
