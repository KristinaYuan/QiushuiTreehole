import { displayText } from '../normalize';
import { normalizeSearchText } from '../search';
import type { Hole } from '../types';

export function findBlockingWord(holeOrText: Hole | unknown, words: readonly string[]): string | undefined {
    if (!words.length) return undefined;
    const raw =
        holeOrText && typeof holeOrText === 'object' && 'text' in holeOrText
            ? (holeOrText as Hole).text
            : holeOrText;
    const normalizedText = normalizeSearchText(displayText(raw));
    if (!normalizedText) return undefined;
    return words.find((word) => {
        const normalizedWord = normalizeSearchText(word).trim();
        return Boolean(normalizedWord) && normalizedText.includes(normalizedWord);
    });
}

export function containsBlockingWord(hole: Hole, words: readonly string[]) {
    return Boolean(findBlockingWord(hole, words));
}
