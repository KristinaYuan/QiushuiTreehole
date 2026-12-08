import { addMockComment, mockHoles, mockTags } from '../mock';
import { normalizeComment } from '../normalize';
import type { Hole, PublishIdentityOptions, Tag, TreeholeComment } from '../types';
import { isDemo, mockImageFiles, waitForDemo } from './demo';
import { uploadMediaImage } from './media';
import { fetchHole, normalizeHole } from './posts';
import { chapiRequest, request } from './transport';

export async function publishHole(
    text: string,
    label?: number,
    image?: File,
    identity: PublishIdentityOptions = { identityTypes: [] },
    rewardCost?: number,
): Promise<Hole> {
    if (rewardCost !== undefined && (!Number.isSafeInteger(rewardCost) || rewardCost < 1)) {
        throw new Error('悬赏树叶数必须是正整数');
    }
    if (isDemo) {
        await waitForDemo();
        const hole: Hole = {
            pid: Math.floor(40000000 + Math.random() * 9000000),
            text,
            type: image ? 'image' : 'text',
            kind: rewardCost === undefined ? 0 : 1,
            reward_cost: rewardCost,
            has_reward_good: rewardCost === undefined ? undefined : 0,
            islz: 1,
            timestamp: Math.floor(Date.now() / 1000),
            likenum: 0,
            reply: 0,
            is_follow: 0,
            is_praise: 0,
            praise_num: 0,
            praise_num_show: 0,
            label_info: mockTags.flatMap((tag) => tag.children ?? []).find((tag) => tag.id === label) as
                | Tag
                | undefined,
            exclusive_id_id: identity.exclusiveId,
            exclusive_id_info: identity.exclusiveId ? { exclusive_id: identity.exclusiveName } : undefined,
            identity_info: identity.identityTypes.length
                ? {
                      department: identity.identityTypes.includes(1) ? '信息科学技术学院' : undefined,
                      gender: identity.identityTypes.includes(2) ? '未设置' : undefined,
                      level: identity.identityTypes.includes(3) ? '学生' : undefined,
                  }
                : undefined,
        };
        mockHoles.unshift(hole);
        if (image) mockImageFiles.set(hole.pid, image);
        return hole;
    }

    const mediaId = image ? await uploadMediaImage(image) : undefined;
    const payload = {
        kind: rewardCost === undefined ? 0 : 1,
        type: image ? 'image' : 'text',
        text,
        tags_ids: label ? String(label) : '',
        media_ids: mediaId ? String(mediaId) : '',
        identity_show: identity.identityTypes.length ? 1 : 0,
        identity_type: identity.identityTypes.join(','),
        ...(rewardCost === undefined ? {} : { reward_cost: rewardCost }),
        ...(identity.exclusiveId ? { exclusive_id_id: identity.exclusiveId } : {}),
    };
    const created = await chapiRequest<number | Hole>('/api/v3/hole/post', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    if (typeof created === 'object' && created?.pid) {
        return normalizeHole({
            ...created,
            kind: created.kind ?? (rewardCost === undefined ? 0 : 1),
            reward_cost: created.reward_cost ?? rewardCost,
            has_reward_good: created.has_reward_good ?? (rewardCost === undefined ? undefined : 0),
            islz: created.islz ?? 1,
        });
    }
    const pid = Number(created);
    if (!Number.isSafeInteger(pid) || pid <= 0) throw new Error('发布成功，但未取得洞号');
    return {
        pid,
        text,
        type: image ? 'image' : 'text',
        kind: rewardCost === undefined ? 0 : 1,
        reward_cost: rewardCost,
        has_reward_good: rewardCost === undefined ? undefined : 0,
        islz: 1,
        timestamp: Math.floor(Date.now() / 1000),
        likenum: 0,
        praise_num: 0,
        praise_num_show: 0,
        is_praise: 0,
        reply: 0,
        is_follow: 0,
        label_info: undefined,
        media_ids: mediaId ? String(mediaId) : undefined,
        exclusive_id_id: identity.exclusiveId,
        exclusive_id_info: identity.exclusiveId ? { exclusive_id: identity.exclusiveName } : undefined,
    };
}

export async function publishComment(
    pid: number,
    text: string,
    replyTo?: TreeholeComment,
    image?: File,
    identity: PublishIdentityOptions = { identityTypes: [] },
): Promise<TreeholeComment> {
    if (isDemo) {
        await waitForDemo();
        const mediaId = image ? await uploadMediaImage(image) : undefined;
        const comment: TreeholeComment = {
            cid: Date.now(),
            pid,
            text,
            name: 'You',
            timestamp: Math.floor(Date.now() / 1000),
            likenum: 0,
            is_lz: mockHoles.find((hole) => hole.pid === pid)?.islz === 1 ? 1 : 0,
            quote: replyTo ? { name_tag: replyTo.name || '洞友', text: replyTo.text } : undefined,
            media_ids: mediaId ? String(mediaId) : undefined,
            exclusive_id_id: identity.exclusiveId,
            exclusive_id_info: identity.exclusiveId ? { exclusive_id: identity.exclusiveName } : undefined,
            identity_info: identity.identityTypes.length
                ? {
                      department: identity.identityTypes.includes(1) ? '信息科学技术学院' : undefined,
                      gender: identity.identityTypes.includes(2) ? '未设置' : undefined,
                      level: identity.identityTypes.includes(3) ? '学生' : undefined,
                  }
                : undefined,
        };
        addMockComment(comment);
        return comment;
    }
    const mediaId = image ? await uploadMediaImage(image) : undefined;
    const created = await chapiRequest<number | TreeholeComment>('/api/v3/comment/post', {
        method: 'POST',
        body: JSON.stringify({
            pid,
            text,
            media_ids: mediaId ? String(mediaId) : '',
            identity_show: identity.identityTypes.length ? 1 : 0,
            identity_type: identity.identityTypes.join(','),
            ...(replyTo ? { comment_id: replyTo.cid } : {}),
            ...(identity.exclusiveId ? { exclusive_id_id: identity.exclusiveId } : {}),
        }),
    });
    if (typeof created === 'object' && created?.cid) {
        return normalizeComment(created);
    }
    const cid = Number(created);
    if (Number.isSafeInteger(cid) && cid > 0) {
        try {
            const comment = await chapiRequest<TreeholeComment>(`/api/v3/comment/get?cid=${cid}`);
            return normalizeComment(comment);
        } catch {
            // The post succeeded; keep the new reply visible even if detail refresh fails.
        }
    }
    return {
        cid: Number.isSafeInteger(cid) && cid > 0 ? cid : Date.now(),
        pid,
        text,
        name: identity.exclusiveName || 'You',
        name_tag: identity.exclusiveName || 'You',
        timestamp: Math.floor(Date.now() / 1000),
        likenum: 0,
        quote: replyTo ? { name_tag: replyTo.name || replyTo.name_tag || '洞友', text: replyTo.text } : undefined,
        media_ids: mediaId ? String(mediaId) : undefined,
        exclusive_id_id: identity.exclusiveId,
        exclusive_id_info: identity.exclusiveId ? { exclusive_id: identity.exclusiveName } : undefined,
    };
}
