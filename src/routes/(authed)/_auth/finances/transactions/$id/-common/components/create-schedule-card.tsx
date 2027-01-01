import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createScheduledTransactionTemplateFn } from "@/app/finance/scheduled/scheduled.functions";
import {
    ScheduledFormSchema,
    type ScheduledFormData,
} from "@/app/finance/scheduled/scheduled.schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogClose,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import {
    DayOfMonthField,
    EndDateField,
    EndTypeField,
    MaxOccurrencesField,
} from "@/routes/(authed)/_auth/finances/-common/components/schedule-transaction-fields";

import { Route } from "../..";

const generateDefaultSchedule = (transactedAt: Date): ScheduledFormData => ({
    endType: "none",
    dayOfMonth: new Date(transactedAt).getDate(),
});

export type CreateScheduleCardProps = {
    transactedAt: Date;
    isDisabled?: boolean;
};

export const CreateScheduleCard = ({ isDisabled, transactedAt }: CreateScheduleCardProps) => {
    const router = useRouter();
    const { transaction } = Route.useLoaderData();
    const { control, handleSubmit, reset } = useForm<ScheduledFormData>({
        resolver: zodResolver(ScheduledFormSchema),
        defaultValues: generateDefaultSchedule(transactedAt),
    });
    const createScheduledTransactionTemplate = useServerFn(createScheduledTransactionTemplateFn);
    const [isOpen, setIsOpen] = useState(false);
    const [isCreating, setIsCreating] = useState(false);

    const watchEndType = useWatch({
        control,
        name: "endType",
    });

    const handleOpenChange = (open: boolean) => {
        setIsOpen(open);
        if (open) {
            reset(generateDefaultSchedule(transactedAt));
        }
    };

    const handleCreate = async (data: ScheduledFormData) => {
        setIsCreating(true);
        try {
            await createScheduledTransactionTemplate({
                data: {
                    id: transaction.id,
                    schedule: {
                        dayOfMonth: data.dayOfMonth,
                        endDate: data.endType === "date" ? (data.endDate ?? null) : null,
                        maxOccurrences:
                            data.endType === "count" ? (data.maxOccurrences ?? null) : null,
                    },
                },
            });
            setIsOpen(false);
            await router.invalidate();
        } catch {
            toast.error("Could not create the schedule. Please try again.");
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <Card variant="flat" className="h-full lg:border-0">
            <CardHeader variant="flat">
                <CardTitle variant="flat">Recurring schedule</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 p-3">
                <CardDescription>Create a monthly schedule from this transaction.</CardDescription>
                <DialogTrigger isOpen={isOpen} onOpenChange={handleOpenChange}>
                    <Button variant="outline" isDisabled={isDisabled || isCreating}>
                        Make recurring
                    </Button>
                    <Dialog>
                        <DialogHeader>
                            <DialogTitle>Make recurring</DialogTitle>
                            <DialogDescription>
                                This transaction becomes the first occurrence in a monthly schedule.
                            </DialogDescription>
                        </DialogHeader>
                        <form
                            className="flex flex-col gap-4"
                            onSubmit={(event) => {
                                // Portal events still bubble to the transaction editor.
                                event.stopPropagation();
                                void handleSubmit(handleCreate)(event);
                            }}
                        >
                            <FieldGroup className="flex flex-col gap-4 border-t border-border pt-5">
                                <DayOfMonthField control={control} name="dayOfMonth" />
                                <EndTypeField control={control} name="endType" />
                                {watchEndType === "date" && (
                                    <EndDateField control={control} name="endDate" />
                                )}
                                {watchEndType === "count" && (
                                    <MaxOccurrencesField control={control} name="maxOccurrences" />
                                )}
                            </FieldGroup>
                            <DialogFooter>
                                <DialogClose variant="outline" isDisabled={isCreating}>
                                    Cancel
                                </DialogClose>
                                <Button type="submit" isDisabled={isCreating}>
                                    {isCreating && <Spinner data-icon="inline-start" />}
                                    Create schedule
                                </Button>
                            </DialogFooter>
                        </form>
                    </Dialog>
                </DialogTrigger>
                {isDisabled && (
                    <p className="text-xs text-muted-foreground">
                        Save changes before creating a schedule.
                    </p>
                )}
            </CardContent>
        </Card>
    );
};
