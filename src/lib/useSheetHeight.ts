import { useLayoutEffect, useRef, type RefObject } from 'react';

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const DURATION = 260;

/**
 * Smooths the height jump of a sheet that resizes itself after it opens
 * (skeleton rows → real content, comment count growth, tab switches).
 *
 * CSS cannot interpolate to or from `auto`, so this measures the element after
 * every commit, pins the previous height, and eases to the measured new one.
 * The inline height is removed on finish, so the element keeps sizing itself.
 */
export function useSheetHeight(ref: RefObject<HTMLElement | null>, active: boolean) {
    const previous = useRef<number | null>(null);
    const cleanup = useRef<(() => void) | null>(null);

    useLayoutEffect(() => {
        const node = ref.current;
        if (!active || !node) {
            previous.current = null;
            return;
        }

        const next = Math.round(node.getBoundingClientRect().height);
        const from = previous.current;
        previous.current = next;
        cleanup.current?.();
        cleanup.current = null;
        if (from === null || Math.abs(from - next) < 1) return;

        const finish = (event: TransitionEvent) => {
            if (event.propertyName !== 'height') return;
            node.style.removeProperty('height');
            node.style.removeProperty('transition');
            node.removeEventListener('transitionend', finish);
            cleanup.current = null;
        };
        const release = () => {
            node.removeEventListener('transitionend', finish);
            node.style.removeProperty('height');
            node.style.removeProperty('transition');
            cleanup.current = null;
        };

        node.style.transition = 'none';
        node.style.height = `${from}px`;
        void node.offsetHeight;
        node.style.transition = `height ${DURATION}ms ${EASE}`;
        node.style.height = `${next}px`;
        node.addEventListener('transitionend', finish);
        cleanup.current = release;

        return () => {
            cleanup.current?.();
            cleanup.current = null;
        };
    });
}
