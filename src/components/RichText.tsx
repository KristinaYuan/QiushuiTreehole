import type { CSSProperties } from 'react';
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { displayText } from '../normalize';

const NO_HIGHLIGHTS: readonly string[] = [];

function escapeRegExp(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createHighlighter(terms: readonly string[]) {
    const usefulTerms = [...new Set(terms.map((term) => term.trim()).filter(Boolean))].sort(
        (left, right) => right.length - left.length,
    );
    if (!usefulTerms.length) return (text: string) => text;
    const pattern = new RegExp(`(${usefulTerms.map(escapeRegExp).join('|')})`, 'giu');
    const foldedTerms = new Set(usefulTerms.map((term) => term.toLocaleLowerCase()));
    return (text: string) => text.split(pattern).map((piece, index) =>
        foldedTerms.has(piece.toLocaleLowerCase()) ? (
            <mark className="search-highlight" key={index}>
                {piece}
            </mark>
        ) : (
            piece
        ),
    );
}

export function RichText({
    text,
    onPid,
    highlightTerms = NO_HIGHLIGHTS,
}: {
    text: unknown;
    onPid?: (pid: number) => void;
    highlightTerms?: readonly string[];
}) {
    const highlight = useMemo(() => createHighlighter(highlightTerms), [highlightTerms]);
    const raw = displayText(text);
    const pieces = useMemo(
        () => raw.split(/(https?:\/\/[^\s]+|#?\d{5,})/g).map((piece) => ({ piece, content: highlight(piece) })),
        [raw, highlight],
    );
    return (
        <>
            {pieces.map(({ piece, content }, index) => {
                if (/^https?:\/\//.test(piece)) {
                    return (
                        <a
                            key={index}
                            href={piece}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(event) => event.stopPropagation()}>
                            {content}
                        </a>
                    );
                }
                const pidMatch = piece.match(/^#?(\d{5,})$/);
                if (pidMatch) {
                    return (
                        <button
                            type="button"
                            className="inline-pid"
                            key={index}
                            onClick={(event) => {
                                event.stopPropagation();
                                onPid?.(Number(pidMatch[1]));
                            }}>
                            {content}
                        </button>
                    );
                }
                return <Fragment key={index}>{content}</Fragment>;
            })}
        </>
    );
}

export function ExpandableRichText({
    text,
    onPid,
    highlightTerms = NO_HIGHLIGHTS,
    className,
    collapsedLines,
}: {
    text: unknown;
    onPid?: (pid: number) => void;
    highlightTerms?: readonly string[];
    className: string;
    collapsedLines: number;
}) {
    const [expanded, setExpanded] = useState(false);
    const [overflowing, setOverflowing] = useState(false);
    const contentRef = useRef<HTMLDivElement>(null);
    const safeText = displayText(text);

    useLayoutEffect(() => {
        setExpanded(false);
        const content = contentRef.current;
        if (!content) return;
        const measure = () => {
            const lineHeight = Number.parseFloat(getComputedStyle(content).lineHeight);
            setOverflowing(Number.isFinite(lineHeight) && content.scrollHeight > lineHeight * collapsedLines + 1);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(content);
        return () => observer.disconnect();
    }, [collapsedLines, safeText]);

    return (
        <div className={`expandable-rich-text ${overflowing ? 'has-overflow' : ''} ${expanded ? 'expanded' : ''}`}>
            <div
                ref={contentRef}
                className={`${className} expandable-rich-text-content`}
                style={{ '--collapsed-lines': collapsedLines } as CSSProperties}>
                <RichText text={safeText} onPid={onPid} highlightTerms={highlightTerms} />
            </div>
            {overflowing && (
                <button
                    type="button"
                    className="expand-text-button"
                    aria-expanded={expanded}
                    onClick={(event) => {
                        event.stopPropagation();
                        setExpanded((current) => !current);
                    }}>
                    {expanded ? '收起' : '展开全文'}
                </button>
            )}
        </div>
    );
}

