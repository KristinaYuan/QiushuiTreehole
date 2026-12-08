import { isDemo, mockImageFiles, mockMediaFiles } from './demo';
import { chapiRequest, getDeviceUuid, readCookie } from './transport';

export async function uploadMediaImage(file: File) {
    if (isDemo) {
        const id = Date.now() + Math.floor(Math.random() * 1000);
        mockMediaFiles.set(id, file);
        return id;
    }
    const form = new FormData();
    form.set('data', file);
    const payload = await chapiRequest<{ id: number }>('/api/v3/media/uploadImage', {
        method: 'POST',
        body: form,
    });
    if (!payload?.id) throw new Error('图片上传失败');
    return payload.id;
}

export async function prepareUploadImage(file: File, maxBytes = 716800): Promise<File> {
    if (!/[\/]jpe?g$|[\/]png$|[\/]gif$/i.test(file.type)) throw new Error('仅支持 JPG、JPEG、PNG 或 GIF 图片');
    if (file.size <= maxBytes) return file;
    if (file.type.toLocaleLowerCase() === 'image/gif')
        throw new Error(`GIF 图片不能超过 ${Math.round(maxBytes / 1024)} KB`);

    const bitmap = await createImageBitmap(file);
    const ratio = Math.min(1, Math.sqrt(maxBytes / file.size) * 0.94, 2000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    const toBlob = (quality: number) =>
        new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('图片压缩失败'))), 'image/jpeg', quality);
        });
    let width = Math.max(1, Math.round(bitmap.width * ratio));
    let height = Math.max(1, Math.round(bitmap.height * ratio));
    let blob: Blob | undefined;

    for (let attempt = 0; attempt < 5; attempt += 1) {
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('图片处理失败');
        context.fillStyle = '#fff';
        context.fillRect(0, 0, width, height);
        context.drawImage(bitmap, 0, 0, width, height);
        blob = await toBlob(Math.max(0.58, 0.86 - attempt * 0.07));
        if (blob.size <= maxBytes) break;
        const reduction = Math.min(0.88, Math.sqrt(maxBytes / blob.size) * 0.92);
        width = Math.max(1, Math.round(width * reduction));
        height = Math.max(1, Math.round(height * reduction));
    }
    bitmap.close();
    if (!blob || blob.size > maxBytes) throw new Error('图片压缩后仍超过 700 KB');
    return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' });
}

export async function fetchCommentImage(mediaId: number, signal?: AbortSignal, original = false) {
    if (isDemo) {
        const file = mockMediaFiles.get(mediaId);
        return file ? URL.createObjectURL(file) : '';
    }
    const headers = new Headers();
    const token = localStorage.getItem('token') || readCookie('pku_token');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('Uuid', getDeviceUuid());
    headers.set('userAgent', 'pku_web');
    const endpoint = original ? 'getMediaBinary' : 'getThumbnail';
    const response = await fetch(`/chapi/api/v3/media/${endpoint}?id=${mediaId}`, {
        headers,
        credentials: 'same-origin',
        signal,
    });
    if (!response.ok) return '';
    return URL.createObjectURL(await response.blob());
}

export async function fetchHoleImage(pid: number, signal?: AbortSignal) {
    if (isDemo) {
        const file = mockImageFiles.get(pid);
        return file ? URL.createObjectURL(file) : '';
    }
    const headers = new Headers();
    const token = readCookie('pku_token');
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('Uuid', getDeviceUuid());
    const response = await fetch(`/api/pku_image/${pid}`, {
        headers,
        credentials: 'same-origin',
        signal,
    });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) return '';
    return URL.createObjectURL(await response.blob());
}
