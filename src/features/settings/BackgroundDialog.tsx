import { Search2Regular } from '@mingcute/react/core-regular';
import { type CSSProperties, useRef, useState } from 'react';
import { saveCustomBackgroundBlob } from '../../lib/backgroundStore';
import { SettingsDialog } from './SettingsDialog';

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
            backgroundBlur: readEffect(
                stored?.backgroundBlur ?? stored?.blur,
                maxBackgroundBlur,
                defaultEffects.backgroundBlur,
            ),
            controlBlur: readEffect(stored?.controlBlur, maxControlBlur, defaultEffects.controlBlur),
        };
    } catch {
        return defaultEffects;
    }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
    return new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), type, quality);
    });
}

async function resizeBackground(file: File): Promise<Blob> {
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
        const webp = await canvasToBlob(canvas, 'image/webp', 0.78);
        if (webp && webp.type === 'image/webp') return webp;
        const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.76);
        if (jpeg) return jpeg;
        throw new Error('Failed to encode background');
    } finally {
        image.close();
    }
}

export function BackgroundDialog({
    background,
    effects,
    onChange,
    onEffectsChange,
    onClose,
}: {
    background: string | null;
    effects: BackgroundEffects;
    onChange: (value: string | null) => void;
    onEffectsChange: (effects: BackgroundEffects) => void;
    onClose: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const saveBackground = async (blob: Blob | null) => {
        try {
            const nextUrl = await saveCustomBackgroundBlob(blob);
            setError('');
            onChange(nextUrl);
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
            if (dialog.current?.open) await saveBackground(resized);
        } catch {
            setError('无法读取这张图片，请尝试其他文件。');
        } finally {
            setBusy(false);
        }
    };

    return (
        <SettingsDialog
            title="自定义背景"
            titleId="background-title"
            closeLabel="关闭背景设置"
            dialogRef={dialog}
            onClose={onClose}
            footer={
                <>
                    {background && (
                        <button
                            className="secondary-button"
                            type="button"
                            disabled={busy}
                            onClick={() => void saveBackground(null)}
                        >
                            移除背景
                        </button>
                    )}
                    <label className="background-file secondary-button">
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
                </>
            }
        >
            <div className="preference-stack">
                <p className="preference-help">背景图片和效果设置保存在此浏览器。</p>
                <div
                    className="background-preview"
                    role="img"
                    aria-label="背景与控件实时预览"
                    style={
                        {
                            '--background-blur': `${effects.backgroundBlur}px`,
                            '--background-opacity': 1 - effects.transparency / 100,
                        } as CSSProperties
                    }
                >
                    {background ? (
                        <img className="background-preview-image" src={background} alt="" />
                    ) : (
                        <div className="background-preview-image is-sample" />
                    )}
                    <div className="background-preview-details" aria-hidden="true" />
                    <div className="background-preview-control" aria-hidden="true">
                        <Search2Regular size={16} />
                        控件预览
                    </div>
                </div>
                <div className="background-sliders">
                    <div className="background-slider preference-choice">
                        <label htmlFor="control-blur">控件模糊</label>
                        <output htmlFor="control-blur">{effects.controlBlur} px</output>
                        <input
                            id="control-blur"
                            type="range"
                            min={0}
                            max={maxControlBlur}
                            value={effects.controlBlur}
                            aria-valuetext={`${effects.controlBlur} 像素`}
                            onChange={(event) =>
                                updateEffect('controlBlur', event.currentTarget.valueAsNumber)
                            }
                        />
                    </div>
                    <div className="background-slider preference-choice">
                        <label htmlFor="background-blur">背景模糊</label>
                        <output htmlFor="background-blur">{effects.backgroundBlur} px</output>
                        <input
                            id="background-blur"
                            type="range"
                            min={0}
                            max={maxBackgroundBlur}
                            value={effects.backgroundBlur}
                            aria-valuetext={`${effects.backgroundBlur} 像素`}
                            onChange={(event) =>
                                updateEffect('backgroundBlur', event.currentTarget.valueAsNumber)
                            }
                        />
                    </div>
                    <div className="background-slider preference-choice">
                        <label htmlFor="background-transparency">背景淡化</label>
                        <output htmlFor="background-transparency">{effects.transparency}%</output>
                        <input
                            id="background-transparency"
                            type="range"
                            min={0}
                            max={100}
                            value={effects.transparency}
                            aria-valuetext={`${effects.transparency}%`}
                            onChange={(event) =>
                                updateEffect('transparency', event.currentTarget.valueAsNumber)
                            }
                        />
                    </div>
                </div>
                {busy && (
                    <p className="preference-help" role="status">
                        正在处理图片…
                    </p>
                )}
                {error && (
                    <p className="preference-help preference-error" role="alert">
                        {error}
                    </p>
                )}
            </div>
        </SettingsDialog>
    );
}
