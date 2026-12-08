import { useEffect, useState } from 'react';
import { updateBlockingWords } from '../api';
import { readPreference, writePreference } from '../lib/preferences';
import type { BlockingWordMode } from '../types';

export function useBlockingWords(setToast: (message: string) => void) {
    const [blockingWords, setBlockingWords] = useState<string[]>([]);
    const [blockingWordMode, setBlockingWordMode] = useState<BlockingWordMode>(() =>
        readPreference('blocking-word-mode') === 'hide' ? 'hide' : 'collapse',
    );
    const [blockingWordsOpen, setBlockingWordsOpen] = useState(false);
    const [blockingWordsBusy, setBlockingWordsBusy] = useState(false);

    useEffect(() => {
        writePreference('blocking-word-mode', blockingWordMode);
    }, [blockingWordMode]);

    const saveBlockingWords = async (words: string[], nextMode: BlockingWordMode) => {
        setBlockingWordsBusy(true);
        try {
            const normalizedWords = [...new Set(words.map((word) => word.trim()).filter(Boolean))];
            await updateBlockingWords(normalizedWords);
            setBlockingWords(normalizedWords);
            setBlockingWordMode(nextMode);
            setBlockingWordsOpen(false);
            setToast(
                nextMode === 'hide' ? '屏蔽词已更新，将彻底隐藏匹配内容' : '屏蔽词已更新，将折叠匹配内容',
            );
        } catch (nextError) {
            setToast(nextError instanceof Error ? nextError.message : '屏蔽词更新失败');
        } finally {
            setBlockingWordsBusy(false);
        }
    };

    return {
        blockingWords,
        setBlockingWords,
        blockingWordMode,
        blockingWordsOpen,
        setBlockingWordsOpen,
        blockingWordsBusy,
        saveBlockingWords,
    };
}
