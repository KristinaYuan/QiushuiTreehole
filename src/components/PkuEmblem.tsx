import type { CSSProperties } from 'react';
import pkuEmblem from '../assets/PKU.svg?inline';

export function PkuEmblem({ className = '' }: { className?: string }) {
    return (
        <span
            className={`pku-emblem ${className}`}
            aria-hidden="true"
            style={{ '--emblem-mask': `url("${pkuEmblem}")` } as CSSProperties}
        >
            <img src={pkuEmblem} alt="" />
        </span>
    );
}
