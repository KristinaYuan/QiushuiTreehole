import { useLayoutEffect, useRef, type RefObject } from 'react';

const duration = 260;
const easing = 'cubic-bezier(0.16, 1, 0.3, 1)';

export function useSheetHeight(ref: RefObject<HTMLElement | null>, active: boolean) {
    const naturalHeight = useRef<number | undefined>(undefined);
    const animation = useRef<Animation | undefined>(undefined);

    useLayoutEffect(() => () => {
        animation.current?.cancel();
        animation.current = undefined;
        naturalHeight.current = undefined;
    }, [active]);

    useLayoutEffect(() => {
        const sheet = ref.current;
        if (!active || !sheet) return;
        const running = animation.current?.playState === 'running';
        const from = running ? sheet.offsetHeight : naturalHeight.current;
        const current = animation.current;
        if (running) current?.cancel();
        const height = sheet.offsetHeight;
        naturalHeight.current = height;
        if (from === undefined || Math.abs(from - height) < 1 ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        animation.current = sheet.animate(
            [{ height: `${from}px` }, { height: `${height}px` }],
            { duration, easing },
        );
    });
}
