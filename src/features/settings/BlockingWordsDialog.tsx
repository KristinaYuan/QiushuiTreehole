import { Delete2Regular, Loading3Regular } from '@mingcute/react/core-regular';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { IconButton } from '../../components/IconButton';
import type { BlockingWordMode } from '../../types';
import { SettingsDialog } from './SettingsDialog';

export function BlockingWordsDialog({
    words,
    mode,
    busy,
    onClose,
    onSave,
}: {
    words: string[];
    mode: BlockingWordMode;
    busy: boolean;
    onClose: () => void;
    onSave: (words: string[], mode: BlockingWordMode) => void;
}) {
    const [draft, setDraft] = useState(words);
    const [draftMode, setDraftMode] = useState(mode);
    const [input, setInput] = useState('');

    useEffect(() => {
        setDraft(words);
        setDraftMode(mode);
        setInput('');
    }, [mode, words]);

    const addWord = (event: FormEvent) => {
        event.preventDefault();
        const additions = input
            .split('|')
            .map((word) => word.trim())
            .filter(Boolean);
        if (!additions.length) return;
        setDraft((current) => [...new Set([...current, ...additions])]);
        setInput('');
    };

    return (
        <SettingsDialog
            title="屏蔽词"
            titleId="blocking-words-title"
            closeLabel="关闭屏蔽词设置"
            onClose={onClose}
            footer={
                <>
                    <button type="button" className="secondary-button" onClick={onClose}>
                        取消
                    </button>
                    <button
                        type="button"
                        className="primary-button"
                        disabled={busy}
                        onClick={() => onSave(draft, draftMode)}
                    >
                        {busy && <Loading3Regular className="spin" size={15} />}
                        保存
                    </button>
                </>
            }
        >
            <div className="preference-stack">
                <fieldset className="preference-fieldset">
                    <legend>匹配方式</legend>
                    <div className="blocking-mode-options">
                        <label className="preference-choice">
                            <input
                                type="radio"
                                name="blocking-word-mode"
                                value="collapse"
                                checked={draftMode === 'collapse'}
                                onChange={() => setDraftMode('collapse')}
                            />
                            <span>
                                <strong>折叠显示</strong>
                                <small>显示提示，并允许手动展开原文</small>
                            </span>
                        </label>
                        <label className="preference-choice">
                            <input
                                type="radio"
                                name="blocking-word-mode"
                                value="hide"
                                checked={draftMode === 'hide'}
                                onChange={() => setDraftMode('hide')}
                            />
                            <span>
                                <strong>彻底隐藏</strong>
                                <small>匹配的树洞不会出现在信息流中</small>
                            </span>
                        </label>
                    </div>
                </fieldset>
                <form className="blocking-word-form" onSubmit={addWord}>
                    <input
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        placeholder="输入新的屏蔽词"
                        aria-label="新的屏蔽词"
                        maxLength={80}
                    />
                    <button type="submit" className="secondary-button" disabled={!input.trim()}>
                        添加
                    </button>
                </form>
                <div className="blocking-word-list">
                    {draft.map((word) => (
                        <div key={word}>
                            <span>{word}</span>
                            <IconButton
                                label={`删除屏蔽词 ${word}`}
                                onClick={() => setDraft((current) => current.filter((item) => item !== word))}
                            >
                                <Delete2Regular size={16} />
                            </IconButton>
                        </div>
                    ))}
                    {!draft.length && <p className="preference-help">还没有屏蔽词</p>}
                </div>
            </div>
        </SettingsDialog>
    );
}
