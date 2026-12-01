import { TrashIcon } from "@phosphor-icons/react";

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

type EntryActionsProps = {
    label: string;
    onDelete: () => void;
    skipDeleteConfirmation?: boolean;
};

export const EntryActions = ({
    label,
    onDelete,
    skipDeleteConfirmation = false,
}: EntryActionsProps) => {
    const deleteButton = (
        <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Delete entry"
            className="shrink-0"
            onPress={skipDeleteConfirmation ? onDelete : undefined}
        >
            <TrashIcon />
        </Button>
    );

    return (
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <span className="min-w-0 truncate text-xs text-muted-foreground">{label}</span>
            {skipDeleteConfirmation ? (
                deleteButton
            ) : (
                <AlertDialogTrigger>
                    {deleteButton}
                    <AlertDialog>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete this resume entry?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This removes the entry from your draft. Your saved resume updates
                                only when you click Save.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel autoFocus>Cancel</AlertDialogCancel>
                            <AlertDialogAction variant="destructive" onPress={onDelete}>
                                Delete
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialog>
                </AlertDialogTrigger>
            )}
        </div>
    );
};
