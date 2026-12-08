import { type ReactNode, type RefObject, useId, useRef } from 'react';
import { SettingsDialog } from './SettingsDialog';

export function ConfirmationDialog({
    title,
    confirmLabel,
    busyLabel,
    busy,
    fallbackFocusRef,
    onClose,
    onConfirm,
    children,
}: {
    title: string;
    confirmLabel: string;
    busyLabel: string;
    busy: boolean;
    fallbackFocusRef: RefObject<HTMLElement | null>;
    onClose: () => void;
    onConfirm: () => Promise<boolean | void>;
    children: ReactNode;
}) {
    const titleId = useId();
    const descriptionId = useId();
    const dialogRef = useRef<HTMLDialogElement>(null);
    const confirming = useRef(false);

    async function confirm() {
        if (busy || confirming.current) return;
        confirming.current = true;
        try {
            if ((await onConfirm()) !== false) dialogRef.current?.close();
        } finally {
            confirming.current = false;
        }
    }

    return (
        <SettingsDialog
            title={title}
            titleId={titleId}
            role="alertdialog"
            descriptionId={descriptionId}
            closeLabel="关闭确认弹窗"
            onClose={() => {
                onClose();
                requestAnimationFrame(() => {
                    if (
                        document.activeElement === document.body ||
                        document.activeElement?.closest('[inert]')
                    ) {
                        fallbackFocusRef.current?.focus({ preventScroll: true });
                    }
                });
            }}
            dialogRef={dialogRef}
            dismissible={!busy}
            footer={
                <>
                    <button
                        type="button"
                        className="secondary-button"
                        data-initial-focus
                        disabled={busy}
                        onClick={() => dialogRef.current?.close()}
                    >
                        取消
                    </button>
                    <button type="button" className="primary-button" disabled={busy} onClick={confirm}>
                        {busy ? busyLabel : confirmLabel}
                    </button>
                </>
            }
        >
            <p className="confirmation-content" id={descriptionId}>
                {children}
            </p>
        </SettingsDialog>
    );
}
