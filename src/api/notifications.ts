import type { NotificationMessage, NotificationType, PageResult } from '../types';
import { isDemo, waitForDemo } from './demo';
import { unwrapPage, type ApiPage } from './pagination';
import { chapiRequest } from './transport';

const demoNotifications: Record<NotificationType, NotificationMessage[]> = {
    int_msg: [
        {
            id: 1,
            pid: 39403877,
            is_read: 0,
            body: {
                type: 5,
                cid: 81002,
                contents: '谢谢提醒。刚刚抬头，今晚的月亮也很好看。',
                created_at: Math.floor(Date.now() / 1000) - 5 * 60,
            },
            hole_info: { pid: 39403877, text: '在未名湖边看到了今年第一片变黄的叶子。' },
        },
    ],
    sys_msg: [
        {
            id: 2,
            type: 1,
            timestamp: Math.floor(Date.now() / 1000) - 2 * 3600,
            content: '欢迎使用秋水（QiushuiTreehole）。',
            is_read: 0,
        },
    ],
};

export async function fetchNotifications(
    messageType: NotificationType,
    page = 1,
    limit = 10,
    signal?: AbortSignal,
): Promise<PageResult<NotificationMessage>> {
    if (isDemo) {
        await waitForDemo(signal);
        const messages = demoNotifications[messageType];
        const start = (page - 1) * limit;
        return {
            items: messages.slice(start, start + limit).map((message) => ({ ...message })),
            total: messages.length,
            lastPage: Math.max(1, Math.ceil(messages.length / limit)),
        };
    }
    const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        message_type: messageType,
    });
    return unwrapPage(
        await chapiRequest<ApiPage<NotificationMessage>>(`/api/v3/message/index?${query}`, { signal }),
    );
}

export async function fetchUnreadNotificationCount(messageType: NotificationType): Promise<number> {
    if (isDemo) return demoNotifications[messageType].filter((message) => !message.is_read).length;
    const query = new URLSearchParams({ message_type: messageType });
    const payload = await chapiRequest<{ count?: number }>(`/api/v3/message/un_read?${query}`);
    return Number(payload?.count ?? 0);
}

export async function markNotificationsRead(messageType: NotificationType) {
    if (isDemo) {
        demoNotifications[messageType].forEach((message) => {
            message.is_read = 1;
        });
        return;
    }
    await chapiRequest<unknown>('/api/v3/message/set_read', {
        method: 'POST',
        body: JSON.stringify({ message_type: messageType }),
    });
}

export async function markNotificationRead(id: number) {
    if (isDemo) {
        const message = Object.values(demoNotifications)
            .flat()
            .find((item) => item.id === id);
        if (message) message.is_read = 1;
        return;
    }
    await chapiRequest<unknown>('/api/v3/message/setIntMsgReadByID', {
        method: 'POST',
        body: JSON.stringify({ id }),
    });
}
