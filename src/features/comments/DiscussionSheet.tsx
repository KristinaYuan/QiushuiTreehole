import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useFocusTrap } from '../../lib/focusTrap';
import { useSheetHeight } from '../../lib/useSheetHeight';

export function DiscussionSheet({
    pid,
    children,
    onClose,
}: {
    pid: number;
    children: ReactNode;
    onClose: () => void;
}) {
    const layerRef = useRef<HTMLDivElement>(null);
    const sheetRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const lastPid = useRef<number>(undefined);
    const closeRef = useRef(onClose);
    useFocusTrap(layerRef, true);
    useSheetHeight(sheetRef, true, contentRef);

    useLayoutEffect(() => {
        closeRef.current = onClose;
    }, [onClose]);

    useLayoutEffect(() => {
        const active = document.activeElement;
        const sheet = sheetRef.current;
        if (!sheet) return;
        if (!sheet.contains(active))
            sheet.querySelector<HTMLButtonElement>('.drawer-close')?.focus({ preventScroll: true });
        const navigating = lastPid.current !== undefined && lastPid.current !== pid;
        lastPid.current = pid;
        if (!navigating || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const animation = sheet.querySelector('.comments-drawer')?.animate(
            [
                { opacity: 0.84, translate: '0 6px' },
                { opacity: 1, translate: '0 0' },
            ],
            { duration: 210, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
        );
        return () => animation?.cancel();
    }, [pid]);

    useEffect(() => {
        document.body.classList.add('drawer-open');
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !document.querySelector('dialog:modal')) {
                closeRef.current();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.classList.remove('drawer-open');
            document.removeEventListener('keydown', onKeyDown);
        };
    }, []);

    return (
        <div
            ref={layerRef}
            className="drawer-layer comments-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`comments-title-${pid}`}
        >
            <button
                type="button"
                className="drawer-scrim"
                aria-label="关闭评论"
                tabIndex={-1}
                onClick={onClose}
            />
            <div className="discussion-sheet" ref={sheetRef}>
                <div className="discussion-sheet-content" ref={contentRef}>
                    {children}
                </div>
            </div>
        </div>
    );
}
