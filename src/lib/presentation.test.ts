import { expect, test } from 'vitest';
import type { TreeholeComment } from '../types';
import { commentAuthorKey } from './presentation';

const reply = { cid: 1, pid: 42, timestamp: 0, text: '评论' } satisfies TreeholeComment;

test('includes all owner replies in one author group without changing other authors', () => {
    expect(commentAuthorKey({ ...reply, name_tag: 'Alice', is_lz: 1 })).toBe('洞主');
    expect(commentAuthorKey({ ...reply, name: '昵称', name_tag: '洞主' })).toBe('洞主');
    expect(commentAuthorKey({ ...reply, name: '洞主' })).toBe('洞主');
    expect(commentAuthorKey({ ...reply, name_tag: 'Alice', is_lz: 0 })).toBe('Alice');
});
