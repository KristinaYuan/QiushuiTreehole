import { CloseRegular } from '@mingcute/react/core-regular';
import { type ReactNode, type RefObject, useLayoutEffect, useRef } from 'react';
import { IconButton } from '../../components/IconButton';

export function SettingsDialog({
    title,
    titleId,
    closeLabel,
    onClose,
    dialogRef,
    dismissible = true,
    children,
    footer,
}: {
    title: string;
    titleId: string;
    closeLabel: string;
    onClose: () => void;
    dialogRef?: RefObject<HTMLDialogElement | null>;
    dismissible?: boolean;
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
            onCancel={(event) => { if (!dismissible) event.preventDefault(); }}
            onClick={(event) => {
                if (dismissible && event.target === event.currentTarget) event.currentTarget.close();
            }}>
            <header>
                <h2 id={titleId}>{title}</h2>
                <IconButton label={closeLabel} disabled={!dismissible} onClick={() => ref.current?.close()}>
                    <CloseRegular size={19} />
                </IconButton>
            </header>
            <div className="settings-content">{children}</div>
            {footer && <footer>{footer}</footer>}
        </dialog>
    );
}
