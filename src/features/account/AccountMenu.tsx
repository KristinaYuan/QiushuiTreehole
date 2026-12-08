import { ExitRegular } from '@mingcute/react/core-regular';
import { useEffect, useId, useRef, useState } from 'react';
import { isDemo, logoutTreehole } from '../../api';
import { PkuEmblem } from '../../components/PkuEmblem';
import { ConfirmationDialog } from '../settings/ConfirmationDialog';
import type { PostingIdentity } from '../../types';
import type { useTreeholeAccount } from './useTreeholeAccount';

export function AccountMenu({
    mobile = false,
    open,
    onOpenChange,
    state,
    identities,
    identitiesLoading,
    identitiesError,
    onNotice,
}: {
    mobile?: boolean;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    state: ReturnType<typeof useTreeholeAccount>;
    identities: PostingIdentity[];
    identitiesLoading: boolean;
    identitiesError: string;
    onNotice: (message: string) => void;
}) {
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    const [confirmingLogout, setConfirmingLogout] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const { account, loading, error, refresh } = state;

    useEffect(() => {
        if (!open) return;
        const closeOutside = (event: PointerEvent) => {
            if (event.target instanceof Node && !root.current?.contains(event.target)) onOpenChange(false);
        };
        const closeWithEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || document.querySelector('dialog:modal')) return;
            if (root.current?.contains(document.activeElement))
                trigger.current?.focus({ preventScroll: true });
            onOpenChange(false);
        };
        document.addEventListener('pointerdown', closeOutside);
        document.addEventListener('keydown', closeWithEscape);
        return () => {
            document.removeEventListener('pointerdown', closeOutside);
            document.removeEventListener('keydown', closeWithEscape);
        };
    }, [open, onOpenChange]);

    async function logout() {
        if (loggingOut) return;
        setLoggingOut(true);
        try {
            await logoutTreehole();
            onOpenChange(false);
            if (isDemo) onNotice('本地预览已模拟注销');
        } catch (failure) {
            onNotice(failure instanceof Error ? failure.message : '注销失败，请重试');
        } finally {
            setLoggingOut(false);
        }
    }

    return (
        <div className={`account-menu ${mobile ? 'mobile-account-menu' : 'desktop-account-menu'}`} ref={root}>
            <button
                type="button"
                ref={trigger}
                className={mobile ? 'mobile-home-button' : 'brand'}
                aria-label="北大账户"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => {
                    onOpenChange(!open);
                    if (!open) refresh();
                }}
            >
                <PkuEmblem className={mobile ? 'mobile-pku-logo' : undefined} />
            </button>
            <div id={panelId} className="popover account-popover" data-open={open || undefined} inert={!open}>
                <div className="account-summary" aria-live="polite">
                    <dl className="account-details">
                        <div>
                            <dt>当前北大账户</dt>
                            <dd>{account?.uid ?? (loading ? '正在读取…' : '账户暂不可用')}</dd>
                        </div>
                        <div>
                            <dt>昵称</dt>
                            {identities.length > 0 ? (
                                identities.map((identity) => (
                                    <dd key={identity.id}>{identity.exclusive_id}</dd>
                                ))
                            ) : (
                                <dd>
                                    {identitiesLoading
                                        ? '正在读取…'
                                        : identitiesError
                                          ? '昵称暂不可用'
                                          : '暂无昵称'}
                                </dd>
                            )}
                        </div>
                        <div>
                            <dt>树叶数量</dt>
                            <dd className="account-leaf-balance">
                                {account?.leafBalance ?? (loading ? '正在读取…' : '—')}
                            </dd>
                        </div>
                    </dl>
                    {error && (
                        <button type="button" className="account-retry" onClick={refresh}>
                            重新读取
                        </button>
                    )}
                    {error && <small>{error}</small>}
                </div>
                <button
                    type="button"
                    className="account-logout"
                    disabled={loggingOut}
                    onClick={() => setConfirmingLogout(true)}
                >
                    <ExitRegular size={16} />
                    {loggingOut ? '正在注销…' : '注销登录'}
                </button>
            </div>
            {confirmingLogout && (
                <ConfirmationDialog
                    title="注销登录"
                    confirmLabel="注销登录"
                    busyLabel="正在注销…"
                    busy={loggingOut}
                    fallbackFocusRef={trigger}
                    onClose={() => setConfirmingLogout(false)}
                    onConfirm={logout}
                >
                    确定要注销当前树洞登录吗？
                </ConfirmationDialog>
            )}
        </div>
    );
}
