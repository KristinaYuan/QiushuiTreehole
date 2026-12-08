import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchTreeholeAccount, type TreeholeAccount } from '../../api';

export function useTreeholeAccount() {
    const [account, setAccount] = useState<TreeholeAccount>();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const active = useRef<AbortController | null>(null);

    const refresh = useCallback(() => {
        if (active.current && !active.current.signal.aborted) return;
        const request = new AbortController();
        active.current = request;
        setError('');
        setLoading(true);
        void fetchTreeholeAccount(request.signal)
            .then((result) => {
                if (!request.signal.aborted) setAccount(result);
            })
            .catch((failure: unknown) => {
                if (request.signal.aborted) return;
                setAccount(undefined);
                setError(failure instanceof Error ? failure.message : '无法读取树洞账户');
            })
            .finally(() => {
                if (active.current === request) active.current = null;
                if (!request.signal.aborted) setLoading(false);
            });
    }, []);

    useEffect(() => () => active.current?.abort(), []);
    return { account, loading, error, refresh };
}
