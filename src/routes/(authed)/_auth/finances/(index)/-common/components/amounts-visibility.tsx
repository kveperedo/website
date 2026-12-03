import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

type AmountsVisibilityToggleProps = {
    hideAmounts: boolean;
    onToggle: () => void;
    isPending: boolean;
};

export function AmountsVisibilityToggle({
    hideAmounts,
    onToggle,
    isPending,
}: AmountsVisibilityToggleProps) {
    const Icon = hideAmounts ? EyeSlashIcon : EyeIcon;

    return (
        <Button
            variant="ghost"
            size="icon-sm"
            onPress={onToggle}
            isDisabled={isPending}
            aria-label={hideAmounts ? "Show amounts" : "Hide amounts"}
            data-testid="amounts-visibility-toggle"
        >
            <Icon />
        </Button>
    );
}
