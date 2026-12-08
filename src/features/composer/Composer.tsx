import {
    CoinRegular,
    Delete2Regular,
    HashtagRegular,
    Loading3Regular,
    PicRegular,
    SendRegular,
} from '@mingcute/react/core-regular';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { publishHole } from '../../api';
import type { Hole, PostingIdentity, TagNode } from '../../types';
import { IconButton } from '../../components/IconButton';
import { TagPicker } from '../tags/TagMenus';
import { ComposerInput } from './ComposerInput';
import { PostingIdentityControls } from './PostingIdentityControls';
import { useComposerDraft } from './useComposerDraft';

export function Composer({
    tags,
    identities,
    onPublished,
    onNotice,
}: {
    tags: TagNode[];
    identities: PostingIdentity[];
    onPublished: (hole: Hole) => void;
    onNotice: (message: string) => void;
}) {
    const {
        text,
        setText,
        image,
        setImage,
        previewUrl,
        exclusiveId,
        setExclusiveId,
        identityTypes,
        setIdentityTypes,
        busy,
        setBusy,
        imageInputRef: inputRef,
        buildIdentity,
        prepareImage,
        resetDraft,
    } = useComposerDraft(identities);
    const [label, setLabel] = useState<number | undefined>();
    const [bountyEnabled, setBountyEnabled] = useState(false);
    const [rewardCostInput, setRewardCostInput] = useState('1');

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        const trimmed = text.trim();
        if ((!trimmed && !image) || busy) return;
        const rewardCost = bountyEnabled ? Number(rewardCostInput) : undefined;
        if (bountyEnabled && (!Number.isSafeInteger(rewardCost) || (rewardCost ?? 0) < 1)) {
            onNotice('请输入大于 0 的整数树叶数');
            return;
        }
        setBusy(true);
        try {
            const upload = await prepareImage();
            const hole = await publishHole(trimmed, label, upload, buildIdentity(), rewardCost);
            onPublished(hole);
            resetDraft();
            setLabel(undefined);
            setBountyEnabled(false);
            setRewardCostInput('1');
            onNotice('发布成功');
        } catch (nextError) {
            onNotice(nextError instanceof Error ? nextError.message : '发布失败');
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="composer" onSubmit={submit}>
            <ComposerInput
                value={text}
                onChange={setText}
                placeholder="分享此刻的想法..."
                aria-label="树洞内容"
                maxLength={5000}
            />
            {image && (
                <div className="composer-attachment">
                    <img src={previewUrl || undefined} alt="待发布图片预览" />
                    <span>{image.name}</span>
                    <IconButton label="移除图片" onClick={() => setImage(undefined)}>
                        <Delete2Regular size={16} />
                    </IconButton>
                </div>
            )}
            {bountyEnabled && (
                <div className="composer-bounty-options">
                    <CoinRegular size={18} />
                    <label htmlFor="composer-reward-cost">悬赏</label>
                    <input
                        id="composer-reward-cost"
                        type="number"
                        min={1}
                        step={1}
                        inputMode="numeric"
                        value={rewardCostInput}
                        onChange={(event) => setRewardCostInput(event.target.value)}
                        aria-label="悬赏树叶数"
                    />
                    <span>树叶</span>
                    <small>发布后立即扣除，未采纳或删除均不返还；可用数额以账户余额为准。</small>
                </div>
            )}
            <div className="composer-footer">
                <div className="composer-tools">
                    <TagPicker
                        tags={tags}
                        value={label}
                        onChange={setLabel}
                        icon={<HashtagRegular size={18} />}
                        placeholder="标签"
                        emptyLabel="不添加标签"
                        ariaLabel="发布标签"
                        className="composer-tag-picker"
                    />
                    <button
                        type="button"
                        className="composer-tool"
                        title="添加图片"
                        onClick={() => inputRef.current?.click()}
                    >
                        <PicRegular size={18} />
                        <span>图片</span>
                    </button>
                    <button
                        type="button"
                        className={`composer-tool ${bountyEnabled ? 'active' : ''}`}
                        aria-pressed={bountyEnabled}
                        title={bountyEnabled ? '取消悬赏' : '发布悬赏树洞'}
                        onClick={() => setBountyEnabled((enabled) => !enabled)}
                    >
                        <CoinRegular size={18} />
                        <span>悬赏</span>
                    </button>
                    <input
                        ref={inputRef}
                        className="visually-hidden"
                        type="file"
                        accept="image/jpeg,image/png,image/gif"
                        onChange={(event) => setImage(event.target.files?.[0])}
                    />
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
                    {text.length > 0 && <span>{text.length}/5000</span>}
                    <button
                        type="submit"
                        className="primary-button"
                        disabled={busy || (!text.trim() && !image)}
                    >
                        {busy ? <Loading3Regular className="spin" size={18} /> : <SendRegular size={18} />}
                        发布
                    </button>
                </div>
            </div>
        </form>
    );
}
