import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';

export type InitOptions = {
    name: string;
    dir: string;
};

const MCP_LANGUAGE_VERSION = '0.0.5';
const MCP_RUNTIME_VERSION = '0.0.5';

export async function resolveInitOptions(args: string[]): Promise<InitOptions> {
    const parsed = parseInitArgs(args);
    let name = parsed.name?.trim() ?? '';
    let dir = parsed.dir?.trim() ?? '';

    if (!name || !dir) {
        if (!input.isTTY) {
            throw new Error('metacode init needs --name and --dir when stdin is not a TTY.');
        }
        const rl = createInterface({ input, output });
        try {
            if (!name) {
                name = (await rl.question('Project name: ')).trim();
            }
            if (!name) {
                throw new Error('Project name is required.');
            }
            const defaultDir = `./${slugName(name)}`;
            if (!dir) {
                const answer = (await rl.question(`Target directory [${defaultDir}]: `)).trim();
                dir = answer.length > 0 ? answer : defaultDir;
            }
        } finally {
            rl.close();
        }
    }

    if (!name) {
        throw new Error('Project name is required.');
    }
    if (!dir) {
        dir = `./${slugName(name)}`;
    }
    return { name, dir: path.resolve(dir) };
}

export async function initProject(options: InitOptions): Promise<void> {
    const target = path.resolve(options.dir);
    await assertEmptyTarget(target);
    const versions = await loadVersions();
    const vars: Record<string, string> = {
        name: options.name,
        slug: slugName(options.name),
        metacodeVersion: versions.metacode,
        mcpVersion: versions.mcp,
        mcpRuntimeVersion: versions.mcpRuntime
    };
    const templateRoot = templateDir();
    await writeTemplateTree(templateRoot, target, vars);
}

function parseInitArgs(args: string[]): { name?: string; dir?: string } {
    let name: string | undefined;
    let dir: string | undefined;
    for (let i = 0; i < args.length; i++) {
        const arg = args[i]!;
        if (arg === '--name') {
            name = args[++i];
            continue;
        }
        if (arg === '--dir' || arg === '-d') {
            dir = args[++i];
            continue;
        }
        throw new Error(`Unknown argument '${arg}'.`);
    }
    return { name, dir };
}

async function assertEmptyTarget(target: string): Promise<void> {
    try {
        const info = await stat(target);
        if (!info.isDirectory()) {
            throw new Error(`Target exists and is not a directory: ${target}`);
        }
        const entries = (await readdir(target)).filter((name) => name !== '.DS_Store');
        if (entries.length > 0) {
            throw new Error(`Target directory is not empty: ${target}`);
        }
    } catch (error) {
        if (isErrno(error) && error.code === 'ENOENT') {
            await mkdir(target, { recursive: true });
            return;
        }
        throw error;
    }
}

async function writeTemplateTree(
    sourceDir: string,
    targetDir: string,
    vars: Record<string, string>
): Promise<void> {
    await mkdir(targetDir, { recursive: true });
    const entries = await readdir(sourceDir, { withFileTypes: true });
    for (const entry of entries) {
        const from = path.join(sourceDir, entry.name);
        const toName = entry.name.endsWith('.tmpl') ? entry.name.slice(0, -5) : entry.name;
        const to = path.join(targetDir, toName);
        if (entry.isDirectory()) {
            await writeTemplateTree(from, to, vars);
            continue;
        }
        const raw = await readFile(from, 'utf8');
        await writeFile(to, applyVars(raw, vars), 'utf8');
    }
}

function applyVars(raw: string, vars: Record<string, string>): string {
    return raw.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
        const value = vars[key];
        if (value === undefined) {
            throw new Error(`Unknown template variable '${key}'.`);
        }
        return value;
    });
}

function templateDir(): string {
    const here = path.dirname(fileURLToPath(import.meta.url));
    return path.resolve(here, '..', '..', 'templates', 'health');
}

async function loadVersions(): Promise<{ metacode: string; mcp: string; mcpRuntime: string }> {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const pkgPath = path.resolve(here, '..', '..', 'package.json');
    const pkg = JSON.parse(await readFile(pkgPath, 'utf8')) as { version?: string };
    if (!pkg.version) {
        throw new Error('Could not read @toolfactory.dev/metacode version.');
    }
    return {
        metacode: pkg.version,
        mcp: MCP_LANGUAGE_VERSION,
        mcpRuntime: MCP_RUNTIME_VERSION
    };
}

export function slugName(name: string): string {
    const slug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return slug.length > 0 ? slug : 'app';
}

function isErrno(error: unknown): error is NodeJS.ErrnoException {
    return error instanceof Error && 'code' in error;
}
