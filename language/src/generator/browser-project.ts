import { readFile } from 'node:fs/promises';
import path from 'node:path';

type TsConfig = {
    extends?: string;
    compilerOptions?: { lib?: unknown };
};

export async function isBrowserProject(fromPath: string): Promise<boolean> {
    let dir = path.resolve(fromPath);
    for (;;) {
        const libs = await projectLibs(dir);
        if (libs !== undefined) {
            return libs.some((entry) => entry.toLowerCase() === 'dom');
        }
        const parent = path.dirname(dir);
        if (parent === dir) {
            return false;
        }
        dir = parent;
    }
}

async function projectLibs(dir: string): Promise<string[] | undefined> {
    const configs = ['tsconfig.json', 'tsconfig.src.json'];
    let found = false;
    const libs: string[] = [];
    for (const name of configs) {
        const filePath = path.join(dir, name);
        const parsed = await readTsConfig(filePath);
        if (!parsed) {
            continue;
        }
        found = true;
        libs.push(...(await collectLibs(filePath, parsed, new Set())));
    }
    return found ? libs : undefined;
}

async function collectLibs(
    filePath: string,
    config: TsConfig,
    seen: Set<string>
): Promise<string[]> {
    const resolved = path.resolve(filePath);
    if (seen.has(resolved)) {
        return [];
    }
    seen.add(resolved);
    const libs = Array.isArray(config.compilerOptions?.lib)
        ? config.compilerOptions.lib.filter((entry): entry is string => typeof entry === 'string')
        : [];
    if (typeof config.extends !== 'string' || config.extends.length === 0) {
        return libs;
    }
    const extendedPath = path.resolve(path.dirname(filePath), config.extends);
    const withJson = extendedPath.endsWith('.json') ? extendedPath : `${extendedPath}.json`;
    const extended = await readTsConfig(withJson);
    if (!extended) {
        return libs;
    }
    return [...libs, ...(await collectLibs(withJson, extended, seen))];
}

async function readTsConfig(filePath: string): Promise<TsConfig | undefined> {
    try {
        return JSON.parse(await readFile(filePath, 'utf8')) as TsConfig;
    } catch {
        return undefined;
    }
}
