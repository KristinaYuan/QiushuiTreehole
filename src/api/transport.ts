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

export async function request<T>(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    const token = readCookie('pku_token');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('Uuid', getDeviceUuid());
    if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

    const response = await fetch(`/api${path}`, {
        ...init,
        headers,
        credentials: 'same-origin',
    });

    if (response.status === 401) {
        const error = new Error('登录状态已失效');
        error.name = 'AuthError';
        throw error;
    }
    if (!response.ok) throw new Error(`请求失败 (${response.status})`);

    const result = (await response.json()) as ApiEnvelope<T>;
    handleBusinessRedirect(result.code);
    if (result.success === false) throw new Error(result.message || '请求未成功');
    return result.data;
}

export async function chapiRequest<T>(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    const token = localStorage.getItem('token') || readCookie('pku_token');
    const xsrfToken = readCookie('XSRF-TOKEN');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (xsrfToken) headers.set('X-XSRF-TOKEN', xsrfToken);
    headers.set('Uuid', getDeviceUuid());
    headers.set('userAgent', 'pku_web');
    if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');

    const response = await fetch(`/chapi${path}`, {
        ...init,
        headers,
        credentials: 'same-origin',
    });
    if (response.status === 401) {
        const error = new Error('登录状态已失效');
        error.name = 'AuthError';
        throw error;
    }
    if (!response.ok) throw new Error(`请求失败 (${response.status})`);

    const result = (await response.json()) as ApiEnvelope<T>;
    handleBusinessRedirect(result.code);
    if (result.success === false || (result.code && result.code !== 20000)) {
        throw new Error(result.message || '请求未成功');
    }
    return result.data;
}
