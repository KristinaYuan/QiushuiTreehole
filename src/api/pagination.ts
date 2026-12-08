import type { PageResult } from '../types';

export interface ApiPage<T> {
    data?: T[];
    list?: T[];
    total?: number;
    last_page?: number;
    current_page?: number;
}

export function unwrapPage<T>(payload: ApiPage<T> | T[]): PageResult<T> {
    if (Array.isArray(payload)) return { items: payload, total: payload.length, lastPage: 1 };
    const items = Array.isArray(payload?.list)
        ? payload.list
        : Array.isArray(payload?.data)
          ? payload.data
          : [];
    return {
        items,
        total: Number(payload?.total ?? items.length),
        lastPage: Number(payload?.last_page ?? 1),
    };
}
