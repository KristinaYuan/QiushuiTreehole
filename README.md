# 秋水（QiushuiTreehole）

秋水是北大树洞的第三方用户脚本，用 React 和 TypeScript 重做网页界面。桌面端保留三栏布局，平板和手机按屏幕宽度调整导航和信息流。使用前请在同一浏览器登录北大树洞。

[安装秋水](https://github.com/Unirevora/QiushuiTreehole/releases/latest/download/QiushuiTreehole.user.js) · [发行记录](https://github.com/Unirevora/QiushuiTreehole/releases) · [界面设计规范](./docs/Qiushui-Design.md)

## 安装

1. Chrome、Edge、Arc 可先安装 [Tampermonkey](https://chrome.google.com/webstore/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)。Safari 可使用 [Userscripts](https://apps.apple.com/cn/app/userscripts/id1463298887) 或 [Tampermonkey](https://apps.apple.com/cn/app/tampermonkey/id6738342400)，并在 Safari 的扩展设置里允许所用扩展访问树洞网站。
2. 打开 [安装链接](https://github.com/Unirevora/QiushuiTreehole/releases/latest/download/QiushuiTreehole.user.js)，按脚本管理器提示完成安装。
3. 在同一浏览器打开已登录的 [北大树洞](https://treehole.pku.edu.cn/web/)。如需恢复官方界面，在脚本管理器里停用秋水，再刷新页面。

若 Chromium 浏览器上的 Tampermonkey 提示缺少脚本运行权限，按浏览器提供的选项启用「允许运行用户脚本」或开发者模式。两种入口适用于不同版本，详见 [Tampermonkey 权限说明](https://www.tampermonkey.net/faq.php?locale=zh#Q209)。

### 自动更新

脚本的 `@updateURL` 和 `@downloadURL` 都指向 GitHub 的最新发行附件。更新检查和自动安装由脚本管理器设置决定。如果发行附件在同一版本号下被替换，可以重新打开安装链接覆盖安装，**1.0.11 的同版本更新属于这种情况**。 [1.0.11 发行说明](https://github.com/Unirevora/QiushuiTreehole/releases/tag/qiushui-v1.0.11)

## 功能

| 功能 | 用法 |
| --- | --- |
| 浏览与收藏 | 在「最新」「关注」「悬赏」之间切换，按标签筛选或继续向下加载。悬赏页标题旁显示树叶余额。收藏可分组，帖子显示个人收藏状态和收藏总数。 |
| 我的 | 浏览以自己通过审核的昵称发布的树洞，有多个昵称时可切换。 |
| 发帖与回复 | 发布文字或图片，使用匿名昵称、自定义昵称或可用的身份标签。悬赏帖支持指定最佳答案。 |
| 评论与引用 | 顶栏可以切换悬浮评论或行内展开。点评论昵称可筛选该用户的回复，也可只看洞主。打开引用后可返回来源，往返时沿用同一个评论浮层。 |
| 点赞、举报与通知 | 帖子和回复均可举报，理由列表和提交都使用树洞接口。顶栏可查看互动与系统通知，支持全部标为已读。 |
| 外观与背景 | 支持浅色、深色和跟随系统。主题色可选北大红、未名蓝、燕园绿、秋水青、博雅紫和银杏金，也可自定义。背景图片、控件模糊、背景模糊与淡化可以分别设置并预览。 |
| 屏蔽词 | 在「偏好」中同步和编辑屏蔽词。命中的帖子及引用可以折叠显示或彻底隐藏。 |
| 账户 | 点击左上角校徽查看当前北大账户，或注销树洞登录。 |

## 搜索与复制语法

### 搜索语法

| 写法 | 作用 |
| --- | --- |
| `关键词` | 将关键词交给树洞搜索接口，多个词可以用空格分隔。 |
| `#洞号` | 按洞号搜索，结果可包含原帖及引用该帖的帖子。 |
| `A \| B`、`A ｜ B` | 分别搜索两边的条件，再按洞号合并去重。 |
| `-:关键词` | 在已加载的候选结果中排除正文包含该词的帖子。 |
| `-:"完整短语"` | 用单引号或双引号包住含空格的排除短语。 |

例如，`机器学习 -:出书` 会从「机器学习」的候选结果中排除含「出书」的帖子。只有排除条件时，秋水按当前信息流分页取得候选，再逐页过滤。按 `/` 可聚焦搜索框，点击搜索框可重新使用本地保存的最近 8 条搜索。

### 快速复制

- 点击洞号复制纯数字。
- 「复制正文」包含洞号、时间、关注数、回复数和正文。
- 「复制正文和评论」会分页取得评论，并附在正文后。桌面端按住 Alt／Option 点击「复制」可直接使用这个选项。

## 使用须知

- 秋水是非官方第三方项目。脚本通过树洞的 `/web/` 页面运行，访问 `/ch/*` 时会跳转至 `/web/`。
- 脚本复用当前浏览器的树洞会话。发帖、评论、点赞、收藏、举报等请求直接发往树洞的同源接口。脚本不会把凭据或帖子交给第三方服务器。脚本声明为 `@grant none`、`@run-at document-start`、`@noframes`。
- 外观、主题色、评论视图、搜索历史和背景保存在当前浏览器。通用偏好使用 `qiushui-treehole-` 前缀，并兼容读取旧版的 `treehole-art-` 键。屏蔽词本身与树洞同步，显示方式保存在本地。
- 反馈问题时可附浏览器、脚本管理器版本、复现步骤和截图，请遮盖树洞内容中的个人信息。 [GitHub Issues](https://github.com/Unirevora/QiushuiTreehole/issues)

## 贡献

项目使用 Bun 1.2.20 管理依赖。安装依赖后，用 `bun run dev` 打开本地预览（默认地址为 `http://127.0.0.1:5173/`）。本地预览使用模拟数据，正式用户脚本构建会剔除这部分数据。

```sh
bun install --frozen-lockfile
bun run dev
bun run check
bun run build:userscript
```

`bun run test` 会运行应用与发版脚本的全部测试。提交前可用 `bun run format` 整理格式，用 `bun run check` 一次检查格式、Lint 和测试。

构建产物为 `dist/QiushuiTreehole.user.js`。发布流程、发布演练和故障恢复见 [发版说明](./docs/RELEASE.md)。

源码和界面资源在 `src/`，TypeScript 子项目配置在 `config/`，发布脚本在 `scripts/`，设计与发版文档在 `docs/`。

## 项目来源与致谢

秋水基于 [Arthals（@zhuozhiyongde）](https://github.com/zhuozhiyongde) 开发的 [Treehole-Art](https://github.com/zhuozhiyongde/Treehole-Art)，保留了上游代码历史。感谢原作者和上游贡献者。

## LICENSE

[GNU General Public License v3.0](./LICENSE)
