import { ArrowRightUpRegular, GithubRegular, InformationRegular } from '@mingcute/react/core-regular';
import { PkuEmblem } from '../../components/PkuEmblem';
import { SettingsDialog } from './SettingsDialog';

const searchSyntax = [
    { query: '关键词', label: '普通搜索' },
    { query: 'A | B', label: '或搜索' },
    { query: '-:关键词', label: '排除结果' },
    { query: '-:"完整短语"', label: '排除短语' },
    { query: '#39403877', label: '按洞号搜索' },
];

export function AboutDialog({ onClose }: { onClose: () => void }) {
    return (
        <SettingsDialog title="关于" titleId="about-title" closeLabel="关闭关于" onClose={onClose}>
            <div className="preference-stack">
                <header className="about-identity">
                    <PkuEmblem />
                    <div>
                        <strong>秋水</strong>
                        <small>QiushuiTreehole · v{__APP_VERSION__}</small>
                    </div>
                </header>

                <p className="preference-help">北大树洞的第三方界面，只替换浏览器里的页面外观。</p>

                <dl className="about-facts">
                    <div>
                        <dt>登录</dt>
                        <dd>复用浏览器已有的树洞登录状态，不记录、不导出 Token。</dd>
                    </div>
                    <div>
                        <dt>数据</dt>
                        <dd>发帖、评论、点赞直接发给树洞，不经过第三方服务器。</dd>
                    </div>
                    <div>
                        <dt>存储</dt>
                        <dd>外观、屏蔽词与背景只保存在此浏览器。</dd>
                    </div>
                </dl>

                <section className="about-syntax">
                    <h3 className="preference-label">搜索语法</h3>
                    <div className="about-syntax-list">
                        {searchSyntax.map((item) => (
                            <div key={item.query}>
                                <code>{item.query}</code>
                                <span>{item.label}</span>
                            </div>
                        ))}
                    </div>
                    <p className="preference-help">
                        <InformationRegular size={14} />
                        语法可以组合使用；按 <kbd>/</kbd> 聚焦搜索框，最近 8 条搜索保存在本地。
                    </p>
                </section>

                <div className="about-links">
                    <a
                        className="secondary-button"
                        href="https://github.com/Unirevora/QiushuiTreehole"
                        target="_blank"
                        rel="noreferrer"
                    >
                        <GithubRegular size={15} />
                        源码
                        <ArrowRightUpRegular size={12} />
                    </a>
                    <a
                        className="secondary-button"
                        href="https://github.com/Unirevora/QiushuiTreehole/issues"
                        target="_blank"
                        rel="noreferrer"
                    >
                        问题反馈
                        <ArrowRightUpRegular size={12} />
                    </a>
                    <p className="preference-help">基于 Treehole-Art · GNU GPL v3.0</p>
                </div>
            </div>
        </SettingsDialog>
    );
}
