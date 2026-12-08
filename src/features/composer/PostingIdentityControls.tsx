import { useEffect, useId, useRef, useState } from 'react';
import { CheckRegular, DownRegular, User4Regular } from '@mingcute/react/core-regular';
import { authorizeIdentityLabels } from '../../api';
import type { PostingIdentity } from '../../types';

const IDENTITY_LABELS = [
    { id: 1, label: '二级单位' },
    { id: 2, label: '性别' },
    { id: 3, label: '类别' },
];

export function PostingIdentityControls({
    identities,
    exclusiveId,
    identityTypes,
    onExclusiveIdChange,
    onIdentityTypesChange,
    onNotice,
}: {
    identities: PostingIdentity[];
    exclusiveId?: number;
    identityTypes: number[];
    onExclusiveIdChange: (id?: number) => void;
    onIdentityTypesChange: (types: number[]) => void;
    onNotice: (message: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const listboxId = useId();
    const current = identities.find((identity) => identity.id === exclusiveId);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (rootRef.current?.contains(event.target as Node)) return;
            setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const toggleIdentityLabels = async (checked: boolean) => {
        if (!checked) {
            onIdentityTypesChange([]);
            return;
        }
        try {
            await authorizeIdentityLabels();
            onIdentityTypesChange([1, 2, 3]);
        } catch (error) {
            onNotice(error instanceof Error ? error.message : '身份标签授权失败');
        }
    };

    const choose = (value: number) => {
        onExclusiveIdChange(value || undefined);
        if (value) onIdentityTypesChange([]);
        setOpen(false);
    };

    return (
        <div className="posting-identity">
            <div className="identity-select" ref={rootRef}>
                <button
                    type="button"
                    className="identity-select-trigger"
                    aria-label="发布身份"
                    aria-haspopup="listbox"
                    aria-expanded={open}
                    aria-controls={listboxId}
                    onClick={() => setOpen((value) => !value)}
                >
                    <User4Regular size={18} />
                    <span>{current?.exclusive_id ?? '匿名发布'}</span>
                    <DownRegular className="identity-select-caret" size={13} />
                </button>
                {open && (
                    <div
                        className="popover identity-popover"
                        id={listboxId}
                        role="listbox"
                        aria-label="发布身份"
                    >
                        <button
                            type="button"
                            role="option"
                            aria-selected={!exclusiveId}
                            className={!exclusiveId ? 'active' : ''}
                            onClick={() => choose(0)}
                        >
                            <span>匿名发布</span>
                            {!exclusiveId && <CheckRegular size={14} />}
                        </button>
                        {identities.map((identity) => (
                            <button
                                type="button"
                                role="option"
                                key={identity.id}
                                aria-selected={exclusiveId === identity.id}
                                className={exclusiveId === identity.id ? 'active' : ''}
                                onClick={() => choose(identity.id)}
                            >
                                <span>{identity.exclusive_id}</span>
                                {exclusiveId === identity.id && <CheckRegular size={14} />}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <label
                className="identity-toggle"
                title={exclusiveId ? '使用昵称时不能展示身份标签' : '展示身份标签'}
            >
                <input
                    type="checkbox"
                    checked={identityTypes.length > 0}
                    disabled={Boolean(exclusiveId)}
                    onChange={(event) => void toggleIdentityLabels(event.target.checked)}
                />
                <span>身份标签</span>
            </label>
            {!exclusiveId && identityTypes.length > 0 && (
                <div className="identity-types" aria-label="选择身份标签">
                    {IDENTITY_LABELS.map((item) => (
                        <label key={item.id}>
                            <input
                                type="checkbox"
                                checked={identityTypes.includes(item.id)}
                                onChange={(event) =>
                                    onIdentityTypesChange(
                                        event.target.checked
                                            ? [...identityTypes, item.id].sort()
                                            : identityTypes.filter((id) => id !== item.id),
                                    )
                                }
                            />
                            <span>{item.label}</span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}
