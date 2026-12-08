# 秋水（QiushuiTreehole）发版说明

本项目的发布链路是一个 Bun 脚本：检查代码格式、运行 Lint 和测试、构建用户脚本、校验产物，然后通过 [GitHub CLI](https://cli.github.com/) 创建 GitHub Release 并上传产物。脚本不使用任何对象存储或 CDN。

脚本的 `@updateURL` 与 `@downloadURL` 固定指向 GitHub Release 的 `releases/latest/download/QiushuiTreehole.user.js`，因此安装后的自动更新只依赖 GitHub。发布校验会拒绝更新地址不符合该值的产物。

## 首次配置

1. 安装依赖：

    ```bash
    bun install
    ```

2. GitHub Release 默认使用 GitHub CLI 的登录状态：

    ```bash
    gh auth login
    ```

    也可以在 `.env` 中填写具有仓库写权限的 `GITHUB_TOKEN`（可从 `.env.example` 复制模板）。脚本会将它作为 `GH_TOKEN` 传给 GitHub CLI。`.env` 已被 Git 忽略，不要把真实令牌提交到仓库。

## 每次发版

版本号的唯一来源是 `package.json`；Vite 会把它自动写入用户脚本的 `@version`。完整发布成功后，脚本会自动把补丁版本加一，例如从 `1.1.0` 推进到 `1.1.1`。如果下一版需要升级次版本或主版本，直接手动修改 `package.json` 即可。

发版时：

1. 运行 `bun run release`。如果 `CHANGELOG.md` 不存在，或没有当前版本的条目，脚本会在文件顶部生成 `## [x.y.z] - YYYY-MM-DD` 草稿并结束。
2. 补充草稿中的发布说明后重新运行 `bun run release`。最新一条 changelog 的版本必须与 `package.json` 一致，该条目会成为 GitHub Release 说明。
3. 正式发布前，脚本会确认同版本尚未正式发布，再自动暂存 `CHANGELOG.md`，并执行 `git commit -S -m "👷 ci: Vx.y.z"`。因此，运行命令前已经暂存的改动会进入同一个 GPG 签名提交；除 `CHANGELOG.md` 外的未暂存改动不会被加入。
4. 发布脚本不要求工作区干净，也不要求当前提交已推送。已有草稿 Release 时会继续发布；`--dry-run` 不会创建发布提交。
5. 如需先演练代码检查、测试和构建：

    ```bash
    bun run release -- --dry-run
    ```

6. 正式发布：

    ```bash
    bun run release
    ```

正式发布依次完成以下操作：

1. 为 changelog 和已有暂存改动创建 GPG 签名提交。
2. 用 `bun run check` 检查格式、Lint 和全部测试，再构建发布产物。
3. 校验产物中的 `@version`，确认脚本包含复制正文及评论的功能，并确认 `@updateURL` 与 `@downloadURL` 都指向 GitHub 的 `releases/latest/download/` 稳定地址。
4. 创建或更新 `qiushui-v<版本号>` GitHub Release 草稿，并上传 `QiushuiTreehole.user.js`。原有 `v<版本号>` 标签用于保留上游版本记录。
5. 将 GitHub Release 从草稿发布为正式版本。
6. 将 `package.json` 的补丁版本加一，作为下一次发布的版本。

如果在第 5 步之前失败，GitHub Release 会留在草稿状态；修复问题后重新运行 `bun run release` 即可续发。

## 可配置项

复制 `.env.example` 创建 `.env`，再在本地填写：

- `GITHUB_TOKEN`：具有仓库写权限的令牌；未配置时使用 `gh auth login` 的登录状态。
- `GITHUB_REPOSITORY`：GitHub 仓库的 `owner/name`，默认为 `Unirevora/QiushuiTreehole`。
