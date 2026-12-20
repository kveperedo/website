import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import type { NetCardScenario } from "@/app/e2e/e2e.service.server";

import {
    getIsE2EAvailableFn,
    resetTestDataFn,
    seedTestDataFn,
    seedTrendsTestDataFn,
} from "@/app/e2e/e2e.functions";
import { BackButton } from "@/components/back-button";
import { Alert } from "@/components/ui/alert";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardGroup, CardHeader, CardTitle } from "@/components/ui/card";

const META: Array<React.JSX.IntrinsicElements["meta"]> = [
    { title: "E2E Tools | Kevin Von Erich Peredo" },
];

export const Route = createFileRoute("/(authed)/_auth/e2e/")({
    head: () => ({ meta: META }),
    component: RouteComponent,
    loader: async () => {
        const isAvailable = await getIsE2EAvailableFn();
        return { isAvailable };
    },
});

function RouteComponent() {
    const { isAvailable } = Route.useLoaderData();
    const reset = useServerFn(resetTestDataFn);
    const seed = useServerFn(seedTestDataFn);
    const seedTrends = useServerFn(seedTrendsTestDataFn);
    const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(
        null,
    );
    const [pending, setPending] = useState<string | null>(null);
    const [openDialog, setOpenDialog] = useState<string | null>(null);

    if (!isAvailable) {
        return (
            <main className="container mx-auto flex min-h-dvh flex-col items-center justify-center px-8 py-16">
                <Card className="w-full max-w-sm">
                    <CardHeader>
                        <CardTitle>Not Available</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">
                            E2E database tools are not available in this environment.
                        </p>
                    </CardContent>
                </Card>
            </main>
        );
    }

    const handleAction = async (
        id: string,
        action: "reset" | "seed" | "seed-trends" | "net-card",
        scenario?: NetCardScenario,
    ) => {
        setPending(id);
        setStatus(null);
        try {
            if (action === "reset") {
                await reset();
                setStatus({ type: "success", message: "Database reset successfully." });
            } else if (action === "seed") {
                await seed();
                setStatus({ type: "success", message: "Database seeded successfully." });
            } else if (action === "net-card" && scenario) {
                await seed({ data: scenario });
                setStatus({ type: "success", message: "Net card test data seeded successfully." });
            } else {
                await seedTrends();
                setStatus({ type: "success", message: "Trends data seeded successfully." });
            }
        } catch {
            setStatus({
                type: "error",
                message:
                    action === "reset"
                        ? "Failed to reset the database."
                        : "Failed to seed the database.",
            });
        } finally {
            setPending(null);
            setOpenDialog(null);
        }
    };

    const dialogs: Array<{
        id: string;
        action: "reset" | "seed" | "seed-trends" | "net-card";
        scenario?: NetCardScenario;
        triggerTestId: string;
        buttonVariant: "default" | "destructive" | "outline";
        buttonLabel: string;
        title: string;
        description: string;
        confirmTestId: string;
        confirmLabel: string;
        confirmingLabel: string;
    }> = [
        {
            id: "reset" as const,
            action: "reset",
            triggerTestId: "reset-database",
            buttonVariant: "destructive" as const,
            buttonLabel: "Reset Database",
            title: "Reset Database",
            description: "This will delete all transactions. This action cannot be undone.",
            confirmTestId: "confirm-reset",
            confirmLabel: "Delete All",
            confirmingLabel: "Resetting...",
        },
        {
            id: "seed" as const,
            action: "seed",
            triggerTestId: "seed-database",
            buttonVariant: "default" as const,
            buttonLabel: "Seed Database",
            title: "Seed Database",
            description: "This will insert sample transactions for the current month.",
            confirmTestId: "confirm-seed",
            confirmLabel: "Insert Data",
            confirmingLabel: "Seeding...",
        },
        {
            id: "seed-trends" as const,
            action: "seed-trends",
            triggerTestId: "seed-trends",
            buttonVariant: "outline" as const,
            buttonLabel: "Seed Trends Data",
            title: "Seed Trends Data",
            description:
                "This will insert sample transactions across the last 6 months for category trends.",
            confirmTestId: "confirm-seed-trends",
            confirmLabel: "Insert Data",
            confirmingLabel: "Seeding...",
        },
        ...(
            [
                ["over-income", "Over Income"],
                ["below-pace", "Below Pace"],
                ["on-pace", "On Pace"],
                ["no-history", "No History"],
            ] as const
        ).map(([scenario, label]) => ({
            id: `net-card-${scenario}`,
            action: "net-card" as const,
            scenario,
            triggerTestId: `seed-net-card-${scenario}`,
            buttonVariant: "outline" as const,
            buttonLabel: `Seed Net Card: ${label}`,
            title: `Seed Net Card: ${label}`,
            description: "This replaces all test data with a dashboard net card scenario.",
            confirmTestId: `confirm-seed-net-card-${scenario}`,
            confirmLabel: "Replace Data",
            confirmingLabel: "Seeding...",
        })),
    ];

    const groups = [
        {
            title: "Sample transactions",
            description: "Add data for this month or the last six months.",
            actions: dialogs.filter(({ action }) => action === "seed" || action === "seed-trends"),
        },
        {
            title: "Dashboard scenarios",
            description: "Replace test data to preview a specific spending pattern.",
            actions: dialogs.filter(({ action }) => action === "net-card"),
        },
        {
            title: "Reset database",
            description: "Permanently delete all test transactions.",
            actions: dialogs.filter(({ action }) => action === "reset"),
        },
    ];

    return (
        <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-5 px-4 py-8 sm:px-6 sm:py-12">
            <BackButton to="/" className="self-start" />
            <h1 className="text-2xl font-semibold tracking-tight">E2E Database Tools</h1>
            {status && (
                <Alert
                    variant={status.type === "success" ? "success" : "destructive"}
                    role={status.type === "success" ? "status" : "alert"}
                >
                    {status.message}
                </Alert>
            )}
            <CardGroup>
                {groups.map(({ title, description, actions }) => (
                    <Card key={title} variant="flat" className="gap-3 p-4 sm:p-6">
                        <h2 className="text-sm font-medium">{title}</h2>
                        <p className="text-sm text-muted-foreground">{description}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                            {actions.map((dialog) => (
                                <AlertDialogTrigger
                                    key={dialog.id}
                                    isOpen={openDialog === dialog.id}
                                    onOpenChange={(open) => setOpenDialog(open ? dialog.id : null)}
                                >
                                    <Button
                                        variant={dialog.buttonVariant}
                                        isDisabled={pending !== null}
                                        className="w-full"
                                        data-testid={dialog.triggerTestId}
                                    >
                                        {dialog.buttonLabel}
                                    </Button>
                                    <AlertDialog>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>{dialog.title}</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                {dialog.description}
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction
                                                variant={
                                                    dialog.action === "reset"
                                                        ? "destructive"
                                                        : "default"
                                                }
                                                data-testid={dialog.confirmTestId}
                                                isDisabled={pending === dialog.id}
                                                onPress={() =>
                                                    handleAction(
                                                        dialog.id,
                                                        dialog.action,
                                                        dialog.scenario,
                                                    )
                                                }
                                            >
                                                {pending === dialog.id
                                                    ? dialog.confirmingLabel
                                                    : dialog.confirmLabel}
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialog>
                                </AlertDialogTrigger>
                            ))}
                        </div>
                    </Card>
                ))}
            </CardGroup>
        </main>
    );
}
