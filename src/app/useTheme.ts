import { useCallback, useEffect, useState } from 'react';
import { readPreference, writePreference } from '../lib/preferences';
import type { ThemeMode } from '../types';

export function useTheme() {
    const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
        const stored = readPreference('theme');
        return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    });

    const updateTheme = useCallback((preference: ThemeMode) => {
        const dark =
            preference === 'dark' ||
            (preference === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.dataset.treeholeTheme = dark ? 'dark' : 'light';
    }, []);

    useEffect(() => {
        updateTheme(themeMode);
        writePreference('theme', themeMode);
        const media = matchMedia('(prefers-color-scheme: dark)');
        const listener = () => themeMode === 'system' && updateTheme(themeMode);
        media.addEventListener('change', listener);
        return () => media.removeEventListener('change', listener);
    }, [themeMode, updateTheme]);

    const cycleTheme = useCallback(() => {
        const systemIsDark = matchMedia('(prefers-color-scheme: dark)').matches;
        setThemeMode((current) => {
            if (current === 'system') return systemIsDark ? 'light' : 'dark';
            if (current === 'light') return systemIsDark ? 'dark' : 'system';
            return systemIsDark ? 'system' : 'light';
        });
    }, []);

    return { themeMode, cycleTheme };
}
