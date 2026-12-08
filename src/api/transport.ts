interface ApiEnvelope<T> {
    success?: boolean;
    code?: number;
    message?: string;
    data: T;
}

export function readCookie(name: string) {
    const prefix = `${encodeURIComponent(name)}=`;
    const item = document.cookie.split('; ').find((part) => part.startsWith(prefix));
    return item ? decodeURIComponent(item.slice(prefix.length)) : '';
}

export function getDeviceUuid() {
    let uuid = localStorage.getItem('pku-uuid');
    if (!uuid) {
        uuid = `Web_PKUHOLE_2.0.0_WEB_UUID_${crypto.randomUUID()}`;
        localStorage.setItem('pku-uuid', uuid);
    }
    return uuid;
}

export function buildAuthHeaders(
    channel: 'api' | 'chapi',
    initHeaders?: HeadersInit,
    body?: BodyInit | null,
) {
    const headers = new Headers(initHeaders);
    const token =
        channel === 'chapi'
            ? localStorage.getItem('token') || readCookie('pku_token')
            : readCookie('pku_token');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('Uuid', getDeviceUuid());
    if (channel === 'chapi') {
        const xsrfToken = readCookie('XSRF-TOKEN');
        if (xsrfToken) headers.set('X-XSRF-TOKEN', xsrfToken);
        headers.set('userAgent', 'pku_web');
    }
    if (body && !(body instanceof FormData) && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }
    return headers;
}

function handleBusinessRedirect(code?: number) {
    const routes: Record<number, string> = {
        40002: '/verification',
        40008: '/verification_user',
        40088: '/verification_user?type=1',
        40009: '/verification_slide_h5?computer=1',
        40099: '/verification_slide_h5?type=1&computer=1',
        40010: '/agreement?computer=1',
    };
    if (code && routes[code]) {
        window.location.assign(routes[code]);
        throw new Error('正在前往安全验证');
    }
}

async function fetchEnvelope<T>(channel: 'api' | 'chapi', path: string, init: RequestInit = {}) {
    const response = await fetch(`/${channel}${path}`, {
        ...init,
        headers: buildAuthHeaders(channel, init.headers, init.body),
        credentials: 'same-origin',
    });

    if (response.status === 401) {
        const error = new Error('登录状态已失效');
        error.name = 'AuthError';
        throw error;
    }
    if (!response.ok) throw new Error(`请求失败 (${response.status})`);

    let result: ApiEnvelope<T>;
    try {
        result = (await response.json()) as ApiEnvelope<T>;
    } catch {
        throw new Error('服务器返回了无效响应');
    }

    handleBusinessRedirect(result.code);
    if (result.success === false || (channel === 'chapi' && result.code && result.code !== 20000)) {
        throw new Error(result.message || '请求未成功');
    }
    return result.data;
}

export function request<T>(path: string, init: RequestInit = {}) {
    return fetchEnvelope<T>('api', path, init);
}

export function chapiRequest<T>(path: string, init: RequestInit = {}) {
    return fetchEnvelope<T>('chapi', path, init);
}
