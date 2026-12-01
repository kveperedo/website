import { format } from "date-fns";

import type { ResumeDate } from "@/app/resume/resume.schema";

const formatResumeMonth = ({ year, month }: ResumeDate) => {
    if (month === null) {
        return `${year}`;
    }

    return format(new Date(year, month - 1, 1), "MMMM yyyy");
};

export const formatResumeDateRange = (start: ResumeDate, end: ResumeDate | null) => {
    return `${formatResumeMonth(start)} - ${end ? formatResumeMonth(end) : "Present"}`;
};

export const formatResumeYearRange = (startYear: number, endYear: number) => {
    return startYear === endYear ? `${startYear}` : `${startYear} - ${endYear}`;
};
