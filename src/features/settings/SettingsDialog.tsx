import { CloseRegular } from '@mingcute/react/core-regular';
import { type ReactNode, type RefObject, useLayoutEffect, useRef } from 'react';
import { IconButton } from '../../components/IconButton';

export function SettingsDialog({
    title,
    titleId,
    closeLabel,
    onClose,
    dialogRef,
    children,
    footer,
}: {
    title: string;
    titleId: string;
    closeLabel: string;
    onClose: () => void;
    dialogRef?: RefObject<HTMLDialogElement | null>;
    children: ReactNode;
    footer?: ReactNode;
}) {
    const localRef = useRef<HTMLDialogElement>(null);
    const ref = dialogRef ?? localRef;

    useLayoutEffect(() => {
        const dialog = ref.current;
        if (dialog && !dialog.open) dialog.showModal();
    }, [ref]);

    return (
        <dialog
            ref={ref}
            className="preferences-dialog"
            aria-labelledby={titleId}
            onClose={onClose}
            onClick={(event) => {
                if (event.target === event.currentTarget) event.currentTarget.close();
            }}>
            <header>
                <h2 id={titleId}>{title}</h2>
                <IconButton label={closeLabel} onClick={() => ref.current?.close()}>
                    <CloseRegular size={19} />
                </IconButton>
            </header>
            <div className="settings-content">{children}</div>
            {footer && <footer>{footer}</footer>}
        </dialog>
    );
}
