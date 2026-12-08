type Preference =
    'theme' | 'theme-color' | 'comment-view' | 'search-history' | 'blocking-word-mode' | 'blocking-words';

export function readPreference(preference: Preference, storage: Pick<Storage, 'getItem'> = localStorage) {
    return storage.getItem(`qiushui-treehole-${preference}`) ?? storage.getItem(`treehole-art-${preference}`);
}

export function writePreference(
    preference: Preference,
    value: string,
    storage: Pick<Storage, 'setItem'> = localStorage,
) {
    storage.setItem(`qiushui-treehole-${preference}`, value);
}
