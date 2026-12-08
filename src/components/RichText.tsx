import type { CSSProperties } from 'react';
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { displayText } from '../normalize';

const NO_HIGHLIGHTS: readonly string[] = [];
const MAX_HIGHLIGHTERS = 32;
const highlighters = new Map<string, ReturnType<typeof createHighlighter>>();
const identityHighlighter = (text: string) => text;
const heightListeners = new WeakMap<Element, (height: number) => void>();
let textObserver: ResizeObserver | undefined;

function observeTextHeight(element: HTMLElement, listener: (height: number) => void) {
    textObserver ??= new ResizeObserver((entries) => {
        for (const entry of entries) heightListeners.get(entry.target)?.(entry.contentRect.height);
    });
    const observer = textObserver;
    heightListeners.set(element, listener);
    observer.observe(element);
    return () => {
        heightListeners.delete(element);
        observer.unobserve(element);
    };
}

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
    return (text: string) =>
        text.split(pattern).map((piece, index) =>
            foldedTerms.has(piece.toLocaleLowerCase()) ? (
                <mark className="search-highlight" key={index}>
                    {piece}
                </mark>
            ) : (
                piece
            ),
        );
}

function highlighterFor(terms: readonly string[]) {
    if (!terms.length) return identityHighlighter;
    const normalized = [...new Set(terms.map((term) => term.trim()).filter(Boolean))].sort(
        (left, right) => right.length - left.length || left.localeCompare(right),
    );
    if (!normalized.length) return identityHighlighter;
    const cacheKey = normalized.join('\0');
    let highlight = highlighters.get(cacheKey);
    if (highlight) {
        highlighters.delete(cacheKey);
        highlighters.set(cacheKey, highlight);
        return highlight;
    }
    highlight = createHighlighter(normalized);
    highlighters.set(cacheKey, highlight);
    if (highlighters.size > MAX_HIGHLIGHTERS) {
        const oldest = highlighters.keys().next();
        if (!oldest.done) highlighters.delete(oldest.value);
    }
    return highlight;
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
    const highlight = highlighterFor(highlightTerms);
    const raw = displayText(text);
    const pieces = useMemo(
        () =>
            raw.split(/(https?:\/\/[^\s]+|#?\d{5,})/g).map((piece, index) => ({
                piece,
                content: highlight(piece),
                isLink: index % 2 === 1 && piece.startsWith('http'),
                pid:
                    index % 2 === 1 && !piece.startsWith('http')
                        ? Number(piece.replace(/^#/, ''))
                        : undefined,
            })),
        [raw, highlight],
    );
    return (
        <>
            {pieces.map(({ piece, content, isLink, pid }, index) => {
                if (isLink) {
                    return (
                        <a
                            key={index}
                            href={piece}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(event) => event.stopPropagation()}
                        >
                            {content}
                        </a>
                    );
                }
                if (pid !== undefined) {
                    return (
                        <button
                            type="button"
                            className="inline-pid"
                            key={index}
                            onClick={(event) => {
                                event.stopPropagation();
                                onPid?.(pid);
                            }}
                        >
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
        return observeTextHeight(content, (height) => {
            const lineHeight = Number.parseFloat(getComputedStyle(content).lineHeight);
            content.parentElement?.style.setProperty('--full-text-height', `${height}px`);
            setOverflowing(Number.isFinite(lineHeight) && height > lineHeight * collapsedLines + 1);
        });
    }, [collapsedLines, safeText]);

    return (
        <div
            className={`expandable-rich-text ${overflowing ? 'has-overflow' : ''} ${expanded ? 'expanded' : ''}`}
        >
            <div
                className={`${className} expandable-rich-text-content`}
                style={{ '--collapsed-lines': collapsedLines } as CSSProperties}
            >
                <div ref={contentRef}>
                    <RichText text={safeText} onPid={onPid} highlightTerms={highlightTerms} />
                </div>
            </div>
            {overflowing && (
                <button
                    type="button"
                    className="expand-text-button"
                    aria-expanded={expanded}
                    onClick={(event) => {
                        event.stopPropagation();
                        setExpanded((current) => !current);
                    }}
                >
                    {expanded ? '收起' : '展开全文'}
                </button>
            )}
        </div>
    );
}
