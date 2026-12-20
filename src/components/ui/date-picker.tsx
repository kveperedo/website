import { CalendarDate } from "@internationalized/date";
import { CalendarIcon } from "@phosphor-icons/react";
import { format } from "date-fns";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger } from "@/components/ui/popover";

function dateToCalendarDate(date: Date): CalendarDate {
    return new CalendarDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

function calendarDateToDate(calendarDate: CalendarDate): Date {
    return new Date(calendarDate.year, calendarDate.month - 1, calendarDate.day);
}

function DatePicker({
    "aria-label": ariaLabel,
    value,
    onChange,
    isDisabled,
}: {
    "aria-label"?: string;
    value?: Date;
    onChange?: (date: Date | undefined) => void;
    isDisabled?: boolean;
}) {
    const [open, setOpen] = React.useState(false);

    return (
        <PopoverTrigger isOpen={open} onOpenChange={setOpen}>
            <Button
                variant="outline"
                aria-label={ariaLabel}
                isDisabled={isDisabled}
                isPressAnimationDisabled
            >
                <CalendarIcon data-icon="inline-start" />
                {value ? (
                    <span className="font-mono">{format(value, "PPP")}</span>
                ) : (
                    <span className="text-muted-foreground">Pick a date</span>
                )}
            </Button>
            <Popover placement="bottom start" className="w-auto p-0">
                <Calendar
                    captionLayout="dropdown"
                    value={value ? dateToCalendarDate(value) : undefined}
                    onChange={(date) => {
                        onChange?.(date ? calendarDateToDate(date as CalendarDate) : undefined);
                        setOpen(false);
                    }}
                />
            </Popover>
        </PopoverTrigger>
    );
}

export { DatePicker };
