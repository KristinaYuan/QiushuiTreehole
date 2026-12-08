import { type ComponentProps, useEffect, useLayoutEffect, useRef } from 'react';

function resizeComposer(textarea: HTMLTextAreaElement) {
    const from = textarea.getBoundingClientRect().height;
    const scrollTop = textarea.scrollTop;
    const limit = Number.parseFloat(getComputedStyle(textarea).maxHeight);

    // Measure the natural height before animating from the current rendered height.
    textarea.style.transition = 'none';
    textarea.style.height = '0px';
    const to = Math.min(textarea.scrollHeight, limit);
    textarea.style.height = `${from}px`;
    void textarea.offsetHeight;
    textarea.style.removeProperty('transition');
    textarea.style.height = `${to}px`;
    textarea.scrollTop = scrollTop;
}

export function ComposerInput({
    value,
    onChange,
    ...props
}: Pick<ComponentProps<'textarea'>, 'placeholder' | 'aria-label' | 'maxLength'> & {
    value: string;
    onChange: (value: string) => void;
}) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useLayoutEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) resizeComposer(textarea);
    }, [value]);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        let width = textarea.getBoundingClientRect().width;
        const observer = new ResizeObserver(() => {
            const nextWidth = textarea.getBoundingClientRect().width;
            if (nextWidth === width) return;
            width = nextWidth;
            resizeComposer(textarea);
        });
        observer.observe(textarea);
        return () => observer.disconnect();
    }, []);

    return (
        <textarea
            {...props}
            ref={textareaRef}
            value={value}
            onChange={(event) => onChange(event.currentTarget.value)}
            rows={1}
        />
    );
}
