import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

const duration = 260;
const easing = 'cubic-bezier(0.16, 1, 0.3, 1)';

export function useSheetHeight(
    ref: RefObject<HTMLElement | null>,
    active: boolean,
    contentRef?: RefObject<HTMLElement | null>,
    measureKey?: unknown,
) {
    const naturalHeight = useRef<number | undefined>(undefined);
    const animation = useRef<Animation | undefined>(undefined);

    const resize = useCallback(
        (height: number) => {
            const sheet = ref.current;
            if (!active || !sheet || naturalHeight.current === height) return;
            const running = animation.current?.playState === 'running';
            const from = running ? sheet.offsetHeight : naturalHeight.current;
            animation.current?.cancel();
            naturalHeight.current = height;
            if (
                from === undefined ||
                Math.abs(from - height) < 1 ||
                window.matchMedia('(prefers-reduced-motion: reduce)').matches
            )
                return;
            animation.current = sheet.animate([{ height: `${from}px` }, { height: `${height}px` }], {
                duration,
                easing,
            });
        },
        [active, ref],
    );

    useLayoutEffect(
        () => () => {
            animation.current?.cancel();
            animation.current = undefined;
            naturalHeight.current = undefined;
        },
        [active],
    );

    useLayoutEffect(() => {
        const content = contentRef?.current;
        if (!active || !content) return;
        resize(content.offsetHeight);
        const observer = new ResizeObserver(([entry]) => {
            if (entry) resize(Math.round(entry.borderBoxSize?.[0]?.blockSize ?? content.offsetHeight));
        });
        observer.observe(content);
        return () => observer.disconnect();
    }, [active, contentRef, resize]);

    useLayoutEffect(() => {
        const sheet = ref.current;
        if (!active || !sheet || contentRef || measureKey === undefined) return;
        if (animation.current?.playState === 'running') {
            // Measure the intrinsic height without losing the current point in the transition.
            const current = animation.current;
            const progress = current.currentTime;
            current.cancel();
            const height = sheet.offsetHeight;
            current.currentTime = progress;
            current.play();
            resize(height);
        } else {
            resize(sheet.offsetHeight);
        }
    }, [active, contentRef, measureKey, ref, resize]);
}
