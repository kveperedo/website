import { createContext, useContext, useEffect, useRef, useState } from "react";

import type { ResumeSectionKey, ResumeSelection } from "./resume-selection";

const scrollToSection = (container: HTMLDivElement, section: ResumeSectionKey) => {
    const blocks = container.querySelectorAll<HTMLElement>(`[data-section="${section}"]`);
    const first = blocks[0];
    const last = blocks[blocks.length - 1];

    if (!first || !last) {
        return;
    }

    const sectionTop = first.getBoundingClientRect().top;
    const sectionHeight = last.getBoundingClientRect().bottom - sectionTop;
    const offset = sectionTop - container.getBoundingClientRect().top;
    // Keep the heading visible when the whole section is too tall to center.
    const inset =
        sectionHeight <= container.clientHeight ? (container.clientHeight - sectionHeight) / 2 : 12;

    container.scrollTo({ top: container.scrollTop + offset - inset, behavior: "smooth" });
};

export const useResumePreviewNavigation = () => {
    const [selection, selectEntry] = useState<ResumeSelection>({ section: "profile" });
    const [highlightSection, setHighlightSection] = useState<ResumeSectionKey | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!highlightSection) {
            return;
        }

        const frame = requestAnimationFrame(() => {
            if (scrollRef.current) {
                scrollToSection(scrollRef.current, highlightSection);
            }
        });
        const timeout = window.setTimeout(() => setHighlightSection(null), 2_300);

        return () => {
            cancelAnimationFrame(frame);
            window.clearTimeout(timeout);
        };
    }, [highlightSection]);

    const selectSection = (section: ResumeSectionKey) => {
        selectEntry({ section });
        setHighlightSection(section);
    };

    const backToSection = () => {
        selectEntry(({ section }) => ({ section }));
    };

    return {
        selection,
        selectEntry,
        selectSection,
        backToSection,
        preview: { scrollRef, highlightSection: highlightSection ?? undefined },
    };
};

export const ResumeNavigationContext = createContext<ReturnType<
    typeof useResumePreviewNavigation
> | null>(null);

export const useResumeNavigationContext = () => {
    const navigation = useContext(ResumeNavigationContext);

    if (!navigation) {
        throw new Error("Resume navigation requires a ResumeEditor.");
    }

    return navigation;
};
