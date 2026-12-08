import { useEffect, useState } from 'react';

export function useToast(durationMs = 2200) {
    const [toast, setToast] = useState('');

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(''), durationMs);
        return () => window.clearTimeout(timer);
    }, [durationMs, toast]);

    return { toast, setToast };
}
