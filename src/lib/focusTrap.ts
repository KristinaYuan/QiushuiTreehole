import { useEffect, type RefObject } from 'react';

const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps keyboard focus inside a modal layer and marks the rest of the page inert,
 * so Tab cannot reach controls hidden behind the scrim.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean) {
    useEffect(() => {
        if (!active) return;
        const container = containerRef.current;
        if (!container) return;

        const siblings = [...(container.parentElement?.children ?? [])].filter(
            (node): node is HTMLElement => node instanceof HTMLElement && node !== container,
        );
        const previousInert = siblings.map((node) => node.inert);
        siblings.forEach((node) => {
            node.inert = true;
        });

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Tab' || (event.target instanceof Element && event.target.closest('dialog:modal'))) return;
            const focusable = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
                (node) => node.offsetParent !== null,
            );
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const focused = document.activeElement;
            if (event.shiftKey && (focused === first || !container.contains(focused))) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && (focused === last || !container.contains(focused))) {
                event.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown, true);

        return () => {
            document.removeEventListener('keydown', onKeyDown, true);
            siblings.forEach((node, index) => {
                node.inert = previousInert[index];
            });
        };
    }, [active, containerRef]);
}
