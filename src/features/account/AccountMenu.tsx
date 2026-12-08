import { ExitRegular } from '@mingcute/react/core-regular';
import { useEffect, useId, useRef, useState } from 'react';
import { isDemo, logoutTreehole } from '../../api';
import { PkuEmblem } from '../../components/PkuEmblem';
import type { useTreeholeAccount } from './useTreeholeAccount';

export function AccountMenu({ mobile = false, open, onOpenChange, state, onNotice }: {
    mobile?: boolean;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    state: ReturnType<typeof useTreeholeAccount>;
    onNotice: (message: string) => void;
}) {
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    const [loggingOut, setLoggingOut] = useState(false);
    const { account, loading, error, refresh } = state;

    useEffect(() => {
        if (!open) return;
        const closeOutside = (event: PointerEvent) => {
            if (event.target instanceof Node && !root.current?.contains(event.target)) onOpenChange(false);
        };
        const closeWithEscape = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            if (root.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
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
        if (loggingOut || !window.confirm('确定要注销当前树洞登录吗？')) return;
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
            <button type="button" ref={trigger} className={mobile ? 'mobile-home-button' : 'brand'}
                aria-label="北大账户" aria-expanded={open} aria-controls={panelId} onClick={() => {
                    onOpenChange(!open);
                    if (!open) refresh();
                }}>
                <PkuEmblem className={mobile ? 'mobile-pku-logo' : undefined} />
            </button>
            <div id={panelId} className="popover account-popover" data-open={open || undefined} inert={!open}>
                <div className="account-summary" aria-live="polite">
                    <span>当前北大账户</span>
                    <strong>{account?.uid ?? (loading ? '正在读取…' : '账户暂不可用')}</strong>
                    {error && <button type="button" className="account-retry" onClick={refresh}>重新读取</button>}
                    {error && <small>{error}</small>}
                </div>
                <button type="button" className="account-logout" disabled={loggingOut} onClick={() => void logout()}>
                    <ExitRegular size={16} />
                    {loggingOut ? '正在注销…' : '注销登录'}
                </button>
            </div>
        </div>
    );
}
