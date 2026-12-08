import { CloseRegular, Delete2Regular, Loading3Regular, PicRegular, SendRegular } from '@mingcute/react/core-regular';
import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { prepareUploadImage, publishComment } from '../../api';
import { IconButton } from '../../components/IconButton';
import { commentSender } from '../../lib/presentation';
import type { PostingIdentity, TreeholeComment } from '../../types';
import { ComposerInput } from '../composer/ComposerInput';
import { PostingIdentityControls } from '../composer/PostingIdentityControls';

export function CommentComposer({
    id,
    pid,
    replyTo,
    identities,
    onPublished,
    onClearReply,
    onNotice,
}: {
    id: string;
    pid: number;
    replyTo?: TreeholeComment;
    identities: PostingIdentity[];
    onPublished: (comment: TreeholeComment, replyCid?: number) => void;
    onClearReply: () => void;
    onNotice: (message: string) => void;
}) {
    const [text, setText] = useState('');
    const [image, setImage] = useState<File>();
    const [exclusiveId, setExclusiveId] = useState<number>();
    const [identityTypes, setIdentityTypes] = useState<number[]>([]);
    const [publishing, setPublishing] = useState(false);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const previewUrl = useMemo(() => (image ? URL.createObjectURL(image) : ''), [image]);
    const replyLabel = replyTo ? `回复 ${commentSender(replyTo)}` : undefined;

    useEffect(
        () => () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        },
        [previewUrl],
    );

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const trimmed = text.trim();
        if ((!trimmed && !image) || publishing) return;
        setPublishing(true);
        try {
            const upload = image ? await prepareUploadImage(image, 1024 * 1024) : undefined;
            const comment = await publishComment(pid, trimmed, replyTo, upload, {
                exclusiveId,
                exclusiveName: identities.find((item) => item.id === exclusiveId)?.exclusive_id,
                identityTypes,
            });
            setText('');
            setImage(undefined);
            setExclusiveId(undefined);
            setIdentityTypes([]);
            onPublished(comment, replyTo?.cid);
            onNotice('评论已发布');
        } catch (nextError) {
            onNotice(nextError instanceof Error ? nextError.message : '评论发布失败');
        } finally {
            setPublishing(false);
        }
    };

    return (
        <form id={id} className="composer comment-composer" onSubmit={submit}>
            {replyLabel && (
                <div className="comment-reply-context">
                    <span>{replyLabel}</span>
                    <IconButton label="取消回复" onClick={onClearReply}>
                        <CloseRegular size={14} />
                    </IconButton>
                </div>
            )}
            <ComposerInput
                value={text}
                onChange={setText}
                placeholder={replyLabel ?? '理性发言，友善互动'}
                aria-label={replyLabel ?? '评论内容'}
                maxLength={1000}
            />
            {image && (
                <div className="composer-attachment">
                    <img src={previewUrl} alt="待发布评论图片预览" />
                    <span>{image.name}</span>
                    <IconButton label="移除图片" onClick={() => setImage(undefined)}>
                        <Delete2Regular size={15} />
                    </IconButton>
                </div>
            )}
            <div className="composer-footer">
                <div className="composer-tools">
                    <button
                        type="button"
                        className="composer-tool"
                        aria-label="添加评论图片"
                        title="添加评论图片"
                        onClick={() => imageInputRef.current?.click()}>
                        <PicRegular size={19} />
                        <span>图片</span>
                    </button>
                    <PostingIdentityControls
                        identities={identities}
                        exclusiveId={exclusiveId}
                        identityTypes={identityTypes}
                        onExclusiveIdChange={setExclusiveId}
                        onIdentityTypesChange={setIdentityTypes}
                        onNotice={onNotice}
                    />
                </div>
                <div className="composer-submit-area">
                    {text.length > 0 && <span>{text.length}/1000</span>}
                    <button type="submit" className="primary-button" disabled={publishing || (!text.trim() && !image)}>
                        {publishing ? <Loading3Regular className="spin" size={16} /> : <SendRegular size={16} />}
                        发布
                    </button>
                </div>
            </div>
            <input
                ref={imageInputRef}
                className="visually-hidden"
                type="file"
                accept="image/jpeg,image/png,image/gif"
                onChange={(event) => {
                    setImage(event.target.files?.[0]);
                    event.target.value = '';
                }}
            />
        </form>
    );
}
