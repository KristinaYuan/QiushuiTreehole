import type { Hole, TreeholeComment } from '../types';

export function IdentityBadges({ item }: { item: Hole | TreeholeComment }) {
    const labels = [
        item.identity_info?.department,
        item.identity_info?.gender,
        item.identity_info?.level,
    ].filter(Boolean) as string[];
    if (!labels.length) return null;
    return (
        <span className="identity-badges">
            {labels.map((label) => (
                <span key={label}>{label}</span>
            ))}
        </span>
    );
}

export function NamedIdentity({ nickname, anonymous }: { nickname: string; anonymous: string }) {
    return (
        <>
            {nickname}
            <span className="anonymous-name">（{anonymous}）</span>
        </>
    );
}
