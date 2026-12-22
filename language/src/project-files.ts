import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

export async function listSiblingMcodeFiles(projectRoot: string): Promise<string[]> {
    return listSiblingFiles(projectRoot, '.mcode');
}

export async function listSiblingApiFiles(projectRoot: string): Promise<string[]> {
    return listSiblingFiles(projectRoot, '.api');
}

export async function listSiblingUiFiles(projectRoot: string): Promise<string[]> {
    return listSiblingFiles(projectRoot, '.ui');
}

async function listSiblingFiles(projectRoot: string, extension: string): Promise<string[]> {
    const entries = await readdir(projectRoot, { withFileTypes: true });
    return entries
        .filter((entry) => entry.isFile() && entry.name.endsWith(extension))
        .map((entry) => path.join(projectRoot, entry.name))
        .sort();
}

export async function resolveMetacodeProjectDirs(inputPaths: string[]): Promise<string[]> {
    const dirs: string[] = [];
    for (const input of inputPaths) {
        const resolved = path.resolve(input);
        let info;
        try {
            info = await stat(resolved);
        } catch {
            throw new Error(`Not a directory: ${resolved}`);
        }
        if (!info.isDirectory()) {
            throw new Error(
                `Expected a project directory, not a file: ${resolved}\n` +
                    `Pass the folder that contains *.mcode (e.g. examples/todo-api).`
            );
        }
        dirs.push(resolved);
    }
    return [...new Set(dirs)];
}
