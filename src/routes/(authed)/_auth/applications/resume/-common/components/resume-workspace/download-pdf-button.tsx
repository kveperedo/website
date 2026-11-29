import { DownloadIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

type DownloadPdfButtonProps = {
    isDisabled?: boolean;
};

export const DownloadPdfButton = ({ isDisabled }: DownloadPdfButtonProps) => {
    return (
        <Button
            variant="secondary"
            size="sm"
            className="print-hide"
            isDisabled={isDisabled}
            onPress={() => window.print()}
        >
            <DownloadIcon className="size-3.5" />
            Download PDF
        </Button>
    );
};
