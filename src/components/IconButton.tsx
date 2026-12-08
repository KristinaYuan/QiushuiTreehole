import type { ComponentPropsWithRef, ReactNode } from 'react';

export function IconButton({
    label,
    children,
    className = '',
    ...props
}: {
    label: string;
    children: ReactNode;
    className?: string;
} & ComponentPropsWithRef<'button'>) {
    return (
        <button
            type="button"
            className={`icon-button ${className}`}
            aria-label={label}
            data-tooltip={label}
            {...props}
        >
            {children}
        </button>
    );
}
