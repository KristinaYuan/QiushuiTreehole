import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCommentImage, fetchHoleImage } from '../api';
import { acquireMedia } from '../lib/mediaResource';
import { ImageLightbox } from './ImageLightbox';

function ZoomableImage({
    src,
    className,
    alt,
    loadOriginal,
}: {
    src: string;
    className: string;
    alt: string;
    loadOriginal?: (signal: AbortSignal) => Promise<string>;
}) {
    const [open, setOpen] = useState(false);
    const imageRef = useRef<HTMLImageElement>(null);
    const close = useCallback(() => {
        setOpen(false);
        window.requestAnimationFrame(() => imageRef.current?.focus());
    }, []);

    return (
        <>
            <img
                ref={imageRef}
                className={className}
                src={src}
                alt={alt}
                role="button"
                tabIndex={0}
                title="点击放大图片"
                onClick={(event) => {
                    event.stopPropagation();
                    setOpen(true);
                }}
                onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    event.stopPropagation();
                    setOpen(true);
                }}
            />
            {open && <ImageLightbox src={src} alt={alt} loadOriginal={loadOriginal} onClose={close} />}
        </>
    );
}

function useMediaSource(type: 'post' | 'thumbnail', id: number) {
    const key = `${type}:${id}`;
    const [source, setSource] = useState<{ key: string; url: string }>();
    useEffect(() => {
        const load = type === 'post' ? fetchHoleImage : fetchCommentImage;
        const lease = acquireMedia(key, (signal) => load(id, signal));
        let active = true;
        void lease.url.then((url) => {
            if (active) setSource({ key, url });
        });
        return () => {
            active = false;
            lease.release();
        };
    }, [type, id, key]);
    return source?.key === key ? source.url : '';
}

export function PostImage({ pid }: { pid: number }) {
    const url = useMediaSource('post', pid);
    return url ? <ZoomableImage className="post-image" src={url} alt={`洞 ${pid} 的配图`} /> : null;
}

function MediaImage({ mediaId, className, alt }: { mediaId: number; className: string; alt: string }) {
    const url = useMediaSource('thumbnail', mediaId);
    const loadOriginal = useCallback(
        (signal: AbortSignal) => fetchCommentImage(mediaId, signal, true),
        [mediaId],
    );
    return url ? (
        <ZoomableImage className={className} src={url} alt={alt} loadOriginal={loadOriginal} />
    ) : null;
}

export function MediaImages({ mediaIds, variant }: { mediaIds?: string; variant: 'post' | 'comment' }) {
    const ids = String(mediaIds ?? '')
        .split(',')
        .map(Number)
        .filter((id) => Number.isSafeInteger(id) && id > 0);
    if (!ids.length) return null;
    return (
        <div className={`${variant}-media-list`}>
            {ids.map((id, index) => (
                <MediaImage
                    mediaId={id}
                    className={variant === 'post' ? 'post-image' : 'comment-image'}
                    alt={variant === 'post' ? `树洞配图 ${index + 1}` : `评论配图 ${index + 1}`}
                    key={id}
                />
            ))}
        </div>
    );
}
