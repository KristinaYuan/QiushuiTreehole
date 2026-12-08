import { expect, test } from 'vitest';
import { readPreference, writePreference } from './preferences';

test('reads a legacy preference until a QiushuiTreehole value is saved', () => {
    const entries = new Map([['treehole-art-blocking-words', '旧屏蔽词']]);
    const storage = {
        getItem: (key: string) => entries.get(key) ?? null,
        setItem: (key: string, value: string) => {
            entries.set(key, value);
        },
    };

    expect(readPreference('blocking-words', storage)).toBe('旧屏蔽词');
    writePreference('blocking-words', '', storage);

    expect(readPreference('blocking-words', storage)).toBe('');
    expect(entries.get('qiushui-treehole-blocking-words')).toBe('');
    expect(entries.get('treehole-art-blocking-words')).toBe('旧屏蔽词');
    expect(readPreference('theme', storage)).toBeNull();
});
