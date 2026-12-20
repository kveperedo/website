import type { PropsWithChildren, ReactNode } from "react";

import { Breadcrumb, BreadcrumbItem, BreadcrumbList } from "@/components/ui/breadcrumb";

export type PageHeaderProps = PropsWithChildren<{
    title: string;
    trailingElement?: ReactNode;
}>;

export const PageHeader = ({ title, trailingElement, children }: PageHeaderProps) => {
    return (
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                <Breadcrumb>
                    <BreadcrumbList>
                        {children}
                        <BreadcrumbItem>
                            <h1 aria-current="page" className="font-semibold text-foreground">
                                {title}
                            </h1>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
            </div>
            {trailingElement && <div className="ml-auto shrink-0">{trailingElement}</div>}
        </div>
    );
};
