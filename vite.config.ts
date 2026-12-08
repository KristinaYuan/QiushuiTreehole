import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import monkey from 'vite-plugin-monkey';
import { readFileSync } from 'node:fs';

const isUserscript = process.env.QIUSHUI_TREEHOLE === '1';
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
    version: string;
};
const repository = 'https://github.com/Unirevora/QiushuiTreehole';
const updateUrl = `${repository}/releases/latest/download/QiushuiTreehole.user.js`;
const emblem = readFileSync(new URL('./src/assets/PKU.svg', import.meta.url));
const icon = `data:image/svg+xml;base64,${emblem.toString('base64')}`;

export default defineConfig(({ command }) => ({
    define: {
        __APP_VERSION__: JSON.stringify(version),
        __PUBLIC_USERSCRIPT__: JSON.stringify(isUserscript && command === 'build'),
    },
    build: {
        assetsInlineLimit: (filePath) =>
            isUserscript && filePath.endsWith('/qihei-lenovo.woff2') ? true : undefined,
        minify: 'oxc',
    },
    plugins: [
        react(),
        ...(isUserscript
            ? [
                  monkey({
                      entry: 'src/main.tsx',
                      userscript: {
                          name: '秋水',
                          namespace: 'https://treehole.pku.edu.cn/',
                          version,
                          description: '为北大树洞打造的现代化第三方界面',
                          icon,
                          author: 'Unirevora',
                          supportURL: `${repository}/issues`,
                          downloadURL: updateUrl,
                          updateURL: updateUrl,
                          match: ['https://treehole.pku.edu.cn/web/*', 'https://treehole.pku.edu.cn/ch/*'],
                          'run-at': 'document-start',
                          grant: 'none',
                          noframes: true,
                          source: repository,
                      },
                      build: {
                          fileName: 'QiushuiTreehole.user.js',
                      },
                  }),
              ]
            : []),
    ],
    server: {
        host: '127.0.0.1',
        port: 5173,
    },
}));
