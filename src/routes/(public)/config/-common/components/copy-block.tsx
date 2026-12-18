import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CopyBlockProps = {
    label: string;
    content: string;
    copyLabel: string;
    wrap?: boolean;
    className?: string;
};

export const CopyBlock = ({ label, content, copyLabel, wrap, className }: CopyBlockProps) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(content);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error("Couldn't copy. Select the text and copy it manually.");
        }
    };

    return (
        <div
            className={cn(
                "relative w-full overflow-hidden rounded-md border border-border bg-background",
                className,
            )}
        >
            <div className="flex items-center justify-between border-b bg-popover px-3 py-1.5">
                <span className="text-xs font-medium text-mint">{label}</span>
                <Button variant="ghost" size="sm" onPress={handleCopy} aria-label={copyLabel}>
                    {copied ? (
                        <>
                            <CheckIcon />
                            <span>Copied!</span>
                        </>
                    ) : (
                        <>
                            <CopyIcon />
                            <span>Copy</span>
                        </>
                    )}
                </Button>
            </div>
            <pre className={cn("overflow-x-auto p-3 sm:p-4", wrap && "whitespace-pre-wrap")}>
                <code className={cn("text-sm leading-relaxed text-body", wrap && "font-sans")}>
                    {content}
                </code>
            </pre>
        </div>
    );
};
