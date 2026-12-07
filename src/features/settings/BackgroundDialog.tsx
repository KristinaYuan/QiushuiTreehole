import { CloseRegular } from '@mingcute/react/core-regular';
import { useEffect, useRef, useState } from 'react';
import { IconButton } from '../../components/IconButton';

const backgroundKey = 'qiushui-custom-background';
const backgroundEffectsKey = 'qiushui-background-effects';
const supportedImages = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const maxFileSize = 24 * 1024 * 1024;
const maxBackgroundBlur = 32;
const maxControlBlur = 40;

type BackgroundEffects = { transparency: number; backgroundBlur: number; controlBlur: number };
const defaultEffects: BackgroundEffects = { transparency: 37, backgroundBlur: 10, controlBlur: 22 };

function readEffect(value: unknown, max: number, fallback: number) {
    return typeof value === 'number' && Number.isFinite(value)
        ? Math.min(max, Math.max(0, Math.round(value)))
        : fallback;
}

export function readBackgroundEffects(): BackgroundEffects {
    try {
        const stored = JSON.parse(localStorage.getItem(backgroundEffectsKey) ?? 'null');
        return {
            transparency: readEffect(stored?.transparency, 100, defaultEffects.transparency),
            backgroundBlur: readEffect(stored?.backgroundBlur ?? stored?.blur, maxBackgroundBlur, defaultEffects.backgroundBlur),
            controlBlur: readEffect(stored?.controlBlur, maxControlBlur, defaultEffects.controlBlur),
        };
    } catch {
        return defaultEffects;
    }
}

export function readBackground() {
    try {
        const stored = localStorage.getItem(backgroundKey);
        return stored && /^data:image\/(webp|jpeg);base64,/.test(stored) ? stored : null;
    } catch {
        return null;
    }
}

async function resizeBackground(file: File) {
    const image = await createImageBitmap(file);
    try {
        const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas unavailable');
        context.fillStyle = '#f7f3ee';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const webp = canvas.toDataURL('image/webp', 0.78);
        return webp.startsWith('data:image/webp;') ? webp : canvas.toDataURL('image/jpeg', 0.76);
    } finally {
        image.close();
    }
}

export function BackgroundDialog({ background, effects, onChange, onEffectsChange, onClose }: {
    background: string | null;
    effects: BackgroundEffects;
    onChange: (value: string | null) => void;
    onEffectsChange: (effects: BackgroundEffects) => void;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (dialog.current && !dialog.current.open) dialog.current.showModal();
    }, []);

    const saveBackground = (value: string | null) => {
        try {
            if (value === null) localStorage.removeItem(backgroundKey);
            else localStorage.setItem(backgroundKey, value);
            setError('');
            onChange(value);
        } catch {
            setError('保存失败，请检查浏览器存储空间或选择较小的图片。');
        }
    };

    const updateEffect = (name: keyof BackgroundEffects, value: number) => {
        const next = { ...effects, [name]: value };
        onEffectsChange(next);
        try {
            localStorage.setItem(backgroundEffectsKey, JSON.stringify(next));
            setError('');
        } catch {
            setError('效果已应用，当前浏览器无法保存这些设置。');
        }
    };

    const selectImage = async (file: File) => {
        setError('');
        if (!supportedImages.includes(file.type) || file.size > maxFileSize) {
            setError('请选择 24 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。');
            return;
        }
        setBusy(true);
        try {
            const resized = await resizeBackground(file);
            if (dialog.current?.open) saveBackground(resized);
        } catch {
            setError('无法读取这张图片，请尝试其他文件。');
        } finally {
            setBusy(false);
        }
    };

    return (
        <dialog ref={dialog} className="background-dialog" aria-labelledby="background-title" onClose={onClose}>
            <header>
                <h2 id="background-title">自定义背景</h2>
                <IconButton label="关闭背景设置" onClick={() => dialog.current?.close()}>
                    <CloseRegular size={19} />
                </IconButton>
            </header>
            <div className="background-settings">
                <p>选择本机图片，设置保存在此浏览器。</p>
                {background && (
                    <div className="background-preview">
                        <img src={background} alt="当前背景预览" />
                    </div>
                )}
                <div className="background-sliders">
                    <div className="background-slider">
                        <label htmlFor="control-blur">控件模糊</label>
                        <output htmlFor="control-blur">{effects.controlBlur} px</output>
                        <input id="control-blur" type="range" min={0} max={maxControlBlur}
                            value={effects.controlBlur} aria-valuetext={`${effects.controlBlur} 像素`}
                            onChange={(event) => updateEffect('controlBlur', event.currentTarget.valueAsNumber)} />
                    </div>
                    <div className="background-slider">
                        <label htmlFor="background-blur">背景模糊</label>
                        <output htmlFor="background-blur">{effects.backgroundBlur} px</output>
                        <input id="background-blur" type="range" min={0} max={maxBackgroundBlur}
                            value={effects.backgroundBlur} aria-valuetext={`${effects.backgroundBlur} 像素`}
                            onChange={(event) => updateEffect('backgroundBlur', event.currentTarget.valueAsNumber)} />
                    </div>
                    <div className="background-slider">
                        <label htmlFor="background-transparency">背景透明度</label>
                        <output htmlFor="background-transparency">{effects.transparency}%</output>
                        <input id="background-transparency" type="range" min={0} max={100}
                            value={effects.transparency} aria-valuetext={`${effects.transparency}%`}
                            onChange={(event) => updateEffect('transparency', event.currentTarget.valueAsNumber)} />
                    </div>
                </div>
                <label className="background-file">
                    <span>{background ? '更换图片' : '选择图片'}</span>
                    <input
                        type="file"
                        accept={supportedImages.join(',')}
                        disabled={busy}
                        onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = '';
                            if (file) void selectImage(file);
                        }}
                    />
                </label>
                {background && (
                    <button className="background-reset" type="button" disabled={busy} onClick={() => saveBackground(null)}>
                        移除背景
                    </button>
                )}
                {busy && <p role="status">正在处理图片…</p>}
                {error && <p className="background-error" role="alert">{error}</p>}
            </div>
        </dialog>
    );
}
