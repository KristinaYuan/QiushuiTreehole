import { useRef, useState } from 'react';
import { prepareUploadImage } from '../../api';
import { usePreviewUrl } from '../../lib/mediaResource';
import type { PostingIdentity, PublishIdentityOptions } from '../../types';

const MAX_UPLOAD_BYTES = 1024 * 1024;

export function useComposerDraft(identities: PostingIdentity[]) {
    const [text, setText] = useState('');
    const [image, setImage] = useState<File | undefined>();
    const [exclusiveId, setExclusiveId] = useState<number | undefined>();
    const [identityTypes, setIdentityTypes] = useState<number[]>([]);
    const [busy, setBusy] = useState(false);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const previewUrl = usePreviewUrl(image);

    const buildIdentity = (): PublishIdentityOptions => ({
        exclusiveId,
        exclusiveName: identities.find((item) => item.id === exclusiveId)?.exclusive_id,
        identityTypes,
    });

    const prepareImage = () =>
        image ? prepareUploadImage(image, MAX_UPLOAD_BYTES) : Promise.resolve(undefined);

    const resetDraft = () => {
        setText('');
        setImage(undefined);
        setExclusiveId(undefined);
        setIdentityTypes([]);
    };

    return {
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
        imageInputRef,
        buildIdentity,
        prepareImage,
        resetDraft,
    };
}
