import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import styles from './styles.css?inline';
import favicon from './assets/favicon.svg?raw';
import headingFont from './assets/fonts/qiushui-heading.woff2?inline';
import headingFontLicense from './assets/fonts/source-han-serif-OFL.txt?raw';

const faviconUrl = `data:image/svg+xml,${encodeURIComponent(favicon)}`;
const localFonts = import.meta.glob<string>('./font/qihei-lenovo.woff2', {
    eager: true,
    import: 'default',
    query: '?url',
});
const interfaceFont = localFonts['./font/qihei-lenovo.woff2'];
// Qiushui Heading is a subset of Adobe Source Han Serif SC SemiBold.
const headingFontStyles = `/*${headingFontLicense}*/\n@font-face{font-family:QiushuiHeading;src:url("${headingFont}") format("woff2");font-weight:600;font-display:swap;}`;

const isNewTreeholePage =
    window.location.hostname === 'treehole.pku.edu.cn' && window.location.pathname.startsWith('/ch/');

if (isNewTreeholePage) {
    window.location.replace('https://treehole.pku.edu.cn/web/');
} else {
    startQiushuiTreehole();
}

function startQiushuiTreehole() {
    const isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);
    const isTreeholeWeb =
        window.location.hostname === 'treehole.pku.edu.cn' && /^\/web\/?$/.test(window.location.pathname);
    const officialSelector =
        'script, style:not(#qiushui-treehole-styles), link[rel="stylesheet"], link[rel="preload"], link[rel="prefetch"], body > #app';
    let officialPageObserver: MutationObserver | null = null;

    function removeMatches(scope: ParentNode) {
        scope.querySelectorAll(officialSelector).forEach((node) => node.remove());
    }

    function removeOfficialPage() {
        removeMatches(document);
        const observer = new MutationObserver((records) => {
            for (const record of records) {
                for (const node of record.addedNodes) {
                    if (!(node instanceof Element)) continue;
                    if (node.matches(officialSelector)) node.remove();
                    else if (node.firstElementChild) removeMatches(node);
                }
            }
        });
        officialPageObserver = observer;
        observer.observe(document.documentElement ?? document, { childList: true, subtree: true });
        window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
    }

    if (isTreeholeWeb) removeOfficialPage();

    function mount() {
        if (!isLocal && !isTreeholeWeb) return;

        if (isTreeholeWeb) {
            officialPageObserver?.disconnect();
            removeMatches(document);
        }
        document.documentElement.classList.add('qiushui-treehole-active');
        document.querySelectorAll('link[rel~="icon"]').forEach((icon) => icon.remove());
        const icon = document.createElement('link');
        icon.rel = 'icon';
        icon.type = 'image/svg+xml';
        icon.href = faviconUrl;
        document.head.appendChild(icon);
        if (!document.getElementById('qiushui-treehole-styles')) {
            const style = document.createElement('style');
            style.id = 'qiushui-treehole-styles';
            const interfaceFontStyles = interfaceFont
                ? `@font-face{font-family:QiushuiQihei;src:url("${interfaceFont}") format("woff2");font-display:swap;}`
                : '';
            style.textContent = [headingFontStyles, interfaceFontStyles, styles].join('\n');
            document.head.appendChild(style);
        }
        let root = document.getElementById('qiushui-treehole-root') ?? document.getElementById('root');
        if (!root) {
            root = document.createElement('div');
            root.id = 'qiushui-treehole-root';
            (document.body ?? document.documentElement).appendChild(root);
        }
        createRoot(root).render(
            <StrictMode>
                <App />
            </StrictMode>,
        );
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount, { once: true });
    } else {
        mount();
    }
}
