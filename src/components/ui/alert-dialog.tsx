"use client";

import * as React from "react";
import {
    Dialog as AlertDialogPrimitive,
    DialogTrigger as AlertDialogPrimitiveTrigger,
    Heading,
    Modal as ModalPrimitive,
    ModalOverlay as ModalOverlayPrimitive,
    Text,
    type DialogTriggerProps as AlertDialogPrimitiveTriggerProps,
    type ModalOverlayProps as ModalOverlayPrimitiveProps,
} from "react-aria-components";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function AlertDialogTrigger({ children, ...props }: AlertDialogPrimitiveTriggerProps) {
    return (
        <AlertDialogPrimitiveTrigger data-slot="alert-dialog-trigger" {...props}>
            {children}
        </AlertDialogPrimitiveTrigger>
    );
}

function AlertDialog({
    className,
    size = "default",
    children,
    ...props
}: Omit<ModalOverlayPrimitiveProps, "children"> & {
    className?: string;
    size?: "default" | "sm";
    children: React.ReactNode;
}) {
    return (
        <ModalOverlayPrimitive
            data-slot="alert-dialog-overlay"
            className={cn(
                "fixed inset-0 isolate z-50 bg-overlay/65 duration-100 data-entering:animate-in data-entering:fade-in-0 data-exiting:animate-out data-exiting:fade-out-0 supports-backdrop-filter:backdrop-blur-xs",
            )}
            {...props}
        >
            <ModalPrimitive
                data-slot="alert-dialog-content"
                data-size={size}
                className={cn(
                    "group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid w-full -translate-x-1/2 -translate-y-1/2 gap-4 rounded-md bg-popover p-5 text-popover-foreground shadow-xl ring-1 ring-border-strong duration-100 outline-none data-entering:animate-in data-entering:fade-in-0 data-entering:zoom-in-95 data-exiting:animate-out data-exiting:fade-out-0 data-exiting:zoom-out-95 data-[size=default]:max-w-xs data-[size=sm]:max-w-xs data-[size=default]:sm:max-w-sm",
                    className,
                )}
            >
                <AlertDialogPrimitive
                    role="alertdialog"
                    className="[display:inherit] [gap:inherit] outline-none"
                >
                    {children}
                </AlertDialogPrimitive>
            </ModalPrimitive>
        </ModalOverlayPrimitive>
    );
}

function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="alert-dialog-header"
            className={cn(
                "grid grid-rows-[auto_1fr] place-items-center gap-1.5 text-center has-data-[slot=alert-dialog-media]:grid-rows-[auto_auto_1fr] has-data-[slot=alert-dialog-media]:gap-x-4 sm:group-data-[size=default]/alert-dialog-content:place-items-start sm:group-data-[size=default]/alert-dialog-content:text-left sm:group-data-[size=default]/alert-dialog-content:has-data-[slot=alert-dialog-media]:grid-rows-[auto_1fr]",
                className,
            )}
            {...props}
        />
    );
}

function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="alert-dialog-footer"
            className={cn(
                "flex flex-col-reverse gap-2 group-data-[size=sm]/alert-dialog-content:grid group-data-[size=sm]/alert-dialog-content:grid-cols-2 sm:flex-row sm:justify-end",
                className,
            )}
            {...props}
        />
    );
}

function AlertDialogMedia({ className, ...props }: React.ComponentProps<"div">) {
    return (
        <div
            data-slot="alert-dialog-media"
            className={cn(
                "mb-2 inline-flex size-10 items-center justify-center rounded-md bg-muted sm:group-data-[size=default]/alert-dialog-content:row-span-2 *:[svg:not([class*='size-'])]:size-6",
                className,
            )}
            {...props}
        />
    );
}

function AlertDialogTitle({
    className,
    ...props
}: Omit<React.ComponentProps<typeof Heading>, "slot">) {
    return (
        <Heading
            slot="title"
            data-slot="alert-dialog-title"
            className={cn(
                "text-base font-semibold tracking-tight sm:group-data-[size=default]/alert-dialog-content:group-has-data-[slot=alert-dialog-media]/alert-dialog-content:col-start-2",
                className,
            )}
            {...props}
        />
    );
}

function AlertDialogDescription({ className, ...props }: React.ComponentProps<typeof Text>) {
    return (
        <Text
            slot="description"
            data-slot="alert-dialog-description"
            className={cn(
                "text-xs/relaxed text-balance text-muted-foreground md:text-pretty *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
                className,
            )}
            {...props}
        />
    );
}

function AlertDialogAction({ className, ...props }: React.ComponentProps<typeof Button>) {
    return (
        <Button slot="close" data-slot="alert-dialog-action" className={cn(className)} {...props} />
    );
}

function AlertDialogCancel({
    className,
    variant = "outline",
    size = "default",
    ...props
}: React.ComponentProps<typeof Button>) {
    return (
        <Button
            slot="close"
            data-slot="alert-dialog-cancel"
            className={cn(className)}
            variant={variant}
            size={size}
            {...props}
        />
    );
}

export {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogTrigger,
};
