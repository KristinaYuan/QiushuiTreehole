import { displayText } from '../normalize';
import type { Hole } from '../types';

export function containsBlockingWord(hole: Hole, words: string[]) {
    const text = displayText(hole.text);
    return words.some((word) => text.includes(word));
}
