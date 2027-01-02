import { TrashIcon } from "@phosphor-icons/react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";

import { deleteTransactionFn } from "@/app/finance/transactions/transactions.functions";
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
import { Spinner } from "@/components/ui/spinner";

import { Route } from "../..";
import { normalizeTransactionSearch } from "../../../../-common/transaction-search";

export const DeleteTransactionButton = () => {
    const { transaction } = Route.useLoaderData();
    const router = useRouter();
    const deleteTransaction = useServerFn(deleteTransactionFn);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = async () => {
        setIsDeleting(true);
        try {
            await deleteTransaction({ data: transaction.id });
            await router.navigate({
                to: "/finances/transactions",
                search: (current) => normalizeTransactionSearch(current),
            });
            await router.invalidate({ sync: true });
        } catch {
            toast.error("Could not delete the transaction. Please try again.");
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <AlertDialogTrigger>
            <Button
                variant="destructive"
                size="sm"
                aria-label="Delete Transaction"
                isDisabled={isDeleting}
            >
                <TrashIcon data-icon="inline-start" />
                Delete
            </Button>
            <AlertDialog>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete this transaction.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        variant="destructive"
                        isDisabled={isDeleting}
                        onPress={handleDelete}
                    >
                        {isDeleting && <Spinner data-icon="inline-start" />}
                        Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialog>
        </AlertDialogTrigger>
    );
};
