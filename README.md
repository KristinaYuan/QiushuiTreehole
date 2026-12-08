# QiushuiTreehole（秋水）

秋水是一个北大树洞网页版用户脚本，可通过 Tampermonkey 运行。

[查看发行版本并安装](https://github.com/Unirevora/QiushuiTreehole/releases/latest)

**上游项目**　秋水基于 Arthals（[@zhuozhiyongde](https://github.com/zhuozhiyongde)）开发的 [Treehole-Art](https://github.com/zhuozhiyongde/Treehole-Art)。感谢原作者和上游贡献者。

## 本地开发

使用 Bun 1.2.20。

```sh
bun install --frozen-lockfile
bun run dev
bun run build:userscript
```

本地预览使用模拟数据，脚本产物位于 `dist/`。

许可证为 [GPL-3.0](./LICENSE)。
