import { fileURLToPath } from 'node:url';
import { commitReleaseChanges } from './release-git.ts';
import { createChangelogDraft, nextPatchVersion, releaseNotesFor } from './release-workflow.ts';

type CommandResult = {
    exitCode: number;
    stderr: string;
    stdout: string;
};

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const packageJsonPath = fileURLToPath(new URL('../package.json', import.meta.url));
const changelogPath = fileURLToPath(new URL('../CHANGELOG.md', import.meta.url));
const artifactPath = fileURLToPath(new URL('../dist/QiushuiTreehole.user.js', import.meta.url));
const packageJson = (await Bun.file(packageJsonPath).json()) as Record<string, unknown> & { version: string };

const args = new Set(process.argv.slice(2));
const dryRun = args.delete('--dry-run');

if (args.has('--help') || args.has('-h')) {
    console.log(`用法：bun run release -- [选项]

选项：
  --dry-run   运行代码检查、测试和构建并校验产物，不上传或创建 Release
  --help      显示帮助`);
    process.exit(0);
}

if (args.size > 0) {
    throw new Error(`未知参数：${[...args].join(', ')}`);
}

const version = packageJson.version;
const tag = `qiushui-v${version}`;
const githubRepository = process.env.GITHUB_REPOSITORY || 'Unirevora/QiushuiTreehole';
const updateUrl = `https://github.com/${githubRepository}/releases/latest/download/QiushuiTreehole.user.js`;

function commandEnvironment(command: string): Record<string, string | undefined> {
    if (command === 'gh' && process.env.GITHUB_TOKEN && !process.env.GH_TOKEN) {
        return { ...process.env, GH_TOKEN: process.env.GITHUB_TOKEN };
    }
    return process.env;
}

async function run(
    command: string[],
    options: { allowFailure?: boolean; capture?: boolean } = {},
): Promise<CommandResult> {
    const capture = options.capture ?? false;
    const processHandle = Bun.spawn(command, {
        cwd: projectRoot,
        env: commandEnvironment(command[0]),
        stdin: 'inherit',
        stdout: capture ? 'pipe' : 'inherit',
        stderr: capture ? 'pipe' : 'inherit',
    });

    const [exitCode, stdout, stderr] = await Promise.all([
        processHandle.exited,
        capture ? new Response(processHandle.stdout).text() : Promise.resolve(''),
        capture ? new Response(processHandle.stderr).text() : Promise.resolve(''),
    ]);

    if (exitCode !== 0 && !options.allowFailure) {
        throw new Error(`命令执行失败：${command.join(' ')}`);
    }

    return { exitCode, stdout: stdout.trim(), stderr: stderr.trim() };
}

function localDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

async function ensureChangelogDraft(targetVersion: string): Promise<{
    changelog: string;
    created: boolean;
}> {
    const file = Bun.file(changelogPath);
    const exists = await file.exists();
    const changelog = exists ? await file.text() : '';

    const updated = createChangelogDraft(targetVersion, changelog, localDate());
    if (updated === undefined) {
        return { changelog, created: false };
    }

    await Bun.write(changelogPath, updated);
    console.log(`[ChangeLog] 已创建 ${targetVersion} 的发布说明草稿`);
    return { changelog: updated, created: true };
}

async function advanceVersion(): Promise<string> {
    const nextVersion = nextPatchVersion(version);
    packageJson.version = nextVersion;
    await Bun.write(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`);
    return nextVersion;
}

async function validateArtifact(path: string): Promise<void> {
    const artifact = Bun.file(path);
    if (!(await artifact.exists())) {
        throw new Error(`构建产物不存在：${path}`);
    }

    const content = await artifact.text();
    const builtVersion = content.match(/^\/\/ @version\s+(\S+)$/m)?.[1];
    if (builtVersion !== version) {
        throw new Error(`产物版本不一致：package.json=${version}，userscript=${builtVersion || '未找到'}`);
    }
    const updateUrlMatch = content.match(/^\/\/ @updateURL\s+(\S+)$/m);
    const downloadUrlMatch = content.match(/^\/\/ @downloadURL\s+(\S+)$/m);
    if (updateUrlMatch?.[1] !== updateUrl || downloadUrlMatch?.[1] !== updateUrl) {
        throw new Error(
            `产物更新地址不符合预期：应为 ${updateUrl}，实际 updateURL=${updateUrlMatch?.[1] || '未找到'}，downloadURL=${downloadUrlMatch?.[1] || '未找到'}`,
        );
    }
    if (!content.includes('正文和评论')) {
        throw new Error(`${path} 缺少复制正文和评论功能`);
    }
}

async function validateGitHubRelease(): Promise<{
    existingDraft: boolean;
}> {
    const currentRelease = await run(
        ['gh', 'release', 'view', tag, '--repo', githubRepository, '--json', 'isDraft'],
        { allowFailure: true, capture: true },
    );
    if (currentRelease.exitCode === 0) {
        const { isDraft } = JSON.parse(currentRelease.stdout) as { isDraft: boolean };
        if (!isDraft) {
            throw new Error(`GitHub Release ${tag} 已存在，拒绝重复发布`);
        }
        return { existingDraft: true };
    }

    const failure = `${currentRelease.stderr}\n${currentRelease.stdout}`;
    if (!/release not found/i.test(failure)) {
        throw new Error(
            `无法检查 GitHub Release ${tag}：${
                currentRelease.stderr || currentRelease.stdout || 'gh 命令执行失败'
            }`,
        );
    }

    return { existingDraft: false };
}

async function publishGitHubDraft(notes: string, existingDraft: boolean): Promise<void> {
    const asset = `${artifactPath}#QiushuiTreehole.user.js`;
    if (existingDraft) {
        console.log(`[GitHub] 更新已有草稿 ${tag}`);
        await run(['gh', 'release', 'upload', tag, asset, '--repo', githubRepository, '--clobber']);
        return;
    }

    console.log(`[GitHub] 创建草稿 ${tag}`);
    await run([
        'gh',
        'release',
        'create',
        tag,
        asset,
        '--repo',
        githubRepository,
        '--title',
        `秋水 v${version}`,
        '--notes',
        notes,
        '--draft',
    ]);
}

async function main(): Promise<void> {
    if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
        throw new Error(`package.json 中的版本号不是合法 SemVer：${version}`);
    }

    const { changelog, created } = await ensureChangelogDraft(version);
    if (created) {
        console.log('[待完善] 请填写 CHANGELOG.md 中的发布说明，然后重新运行发布命令');
        return;
    }
    const notes = releaseNotesFor(version, changelog);

    let existingDraft = false;
    if (!dryRun) {
        ({ existingDraft } = await validateGitHubRelease());
        await commitReleaseChanges(version, run);
    }

    console.log(`[Release] 秋水 v${version}（${tag}）`);
    console.log('[检查] 检查格式、Lint 和测试');
    await run(['bun', 'run', 'check']);
    console.log('[构建] 生成用户脚本');
    await run(['bun', 'run', 'build:userscript']);
    await validateArtifact(artifactPath);

    if (dryRun) {
        console.log(`[演练完成] 将创建 GitHub Release ${tag}`);
        return;
    }

    await publishGitHubDraft(notes, existingDraft);

    console.log(`[GitHub] 发布 ${tag}`);
    await run(['gh', 'release', 'edit', tag, '--repo', githubRepository, '--draft=false']);

    const nextVersion = await advanceVersion();
    console.log(`[版本] ${version} -> ${nextVersion}`);

    console.log(`[发布完成] ${updateUrl}`);
}

main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`\n[发布失败] ${message}`);
    console.error('若已创建 GitHub 草稿，修复问题后可直接重新运行同一命令续发。');
    process.exit(1);
});
