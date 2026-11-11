import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, it } from 'node:test';
import { loadMetacodePaths } from '../cli/load.js';
import { generateProject } from './generate.js';

const execFileAsync = promisify(execFile);
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const tscBin = path.join(repoRoot, 'node_modules/typescript/bin/tsc');

describe('generate → tsc', () => {
    it('compiles cross-module types, local effects, call, and empty bodies', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-tsc-'));
        try {
            await writeFile(
                path.join(projectRoot, 'package.json'),
                JSON.stringify({ name: 'tsc-fixture', version: '0.0.1' })
            );
            await writeFile(
                path.join(projectRoot, 'tsconfig.json'),
                JSON.stringify({
                    compilerOptions: {
                        target: 'ES2022',
                        module: 'NodeNext',
                        moduleResolution: 'NodeNext',
                        strict: true,
                        noEmit: true,
                        skipLibCheck: true,
                        rootDir: '.',
                        paths: {
                            '*': ['./*']
                        }
                    },
                    include: ['src/**/*.ts']
                })
            );

            await writeFile(
                path.join(projectRoot, 'shared.mcode'),
                `module shared
version v1
type Thing {
  label: String
}
command notify(value: String) {
  on success {
  }
}
`
            );
            await writeFile(
                path.join(projectRoot, 'app.mcode'),
                `module app
version v1
import shared
type Own {
  value: String
}
effects {
  local(value: String)
  ping(value: String): shared.Thing
}
command follow(value: String) {
  on success {
  }
}
command start(value: String, own: Own): { value: String } {
  on success {
    ping result: shared.Thing
    local
    call (follow)
    call (shared.notify)
  }
}
query peek(box: { nested: {} }): { value: String } {
  set value: String
}
`
            );

            const loaded = await loadMetacodePaths([projectRoot]);
            assert.equal(loaded.modules.length, 2);
            await generateProject({ projectRoot, modules: loaded.modules });

            await mkdir(path.join(projectRoot, 'src/app'), { recursive: true });
            await mkdir(path.join(projectRoot, 'src/shared'), { recursive: true });
            await writeFile(
                path.join(projectRoot, 'src/app/startFunctions.ts'),
                `import type { StartFunctions } from '../generated/app/startFunctions.js';

export const startFunctions: StartFunctions = {
    async resolveOutcome() {
        return 'success';
    }
};
`
            );
            await writeFile(
                path.join(projectRoot, 'src/app/followFunctions.ts'),
                `import type { FollowFunctions } from '../generated/app/followFunctions.js';

export const followFunctions: FollowFunctions = {
    async resolveOutcome() {
        return 'success';
    }
};
`
            );
            await writeFile(
                path.join(projectRoot, 'src/app/peekFunctions.ts'),
                `import type { PeekFunctions } from '../generated/app/peekFunctions.js';

export const peekFunctions: PeekFunctions = {
    async setValue(bag) {
        bag.value = 'x';
    }
};
`
            );
            await writeFile(
                path.join(projectRoot, 'src/app/migrate.ts'),
                `export function migrateBag(
    command: string,
    _bagVersion: string,
    bag: object
): { command: string; bag: object } {
    return { command, bag };
}
`
            );
            await writeFile(
                path.join(projectRoot, 'src/shared/migrate.ts'),
                `export function migrateBag(
    command: string,
    _bagVersion: string,
    bag: object
): { command: string; bag: object } {
    return { command, bag };
}
`
            );
            await writeFile(
                path.join(projectRoot, 'src/shared/notifyFunctions.ts'),
                `import type { NotifyFunctions } from '../generated/shared/notifyFunctions.js';

export const notifyFunctions: NotifyFunctions = {
    async resolveOutcome() {
        return 'success';
    }
};
`
            );

            await execFileAsync(process.execPath, [tscBin, '-p', projectRoot], {
                cwd: projectRoot
            });
        } finally {
            await rm(projectRoot, { recursive: true, force: true });
        }
    });

    it('emits Any as unknown in gateways, query bags, and compiles', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-any-'));
        try {
            await writeFile(
                path.join(projectRoot, 'package.json'),
                JSON.stringify({ name: 'any-fixture', version: '0.0.1' })
            );
            await writeFile(
                path.join(projectRoot, 'tsconfig.json'),
                JSON.stringify({
                    compilerOptions: {
                        target: 'ES2022',
                        module: 'NodeNext',
                        moduleResolution: 'NodeNext',
                        strict: true,
                        noEmit: true,
                        skipLibCheck: true,
                        rootDir: '.',
                        paths: {
                            '*': ['./*']
                        }
                    },
                    include: ['src/**/*.ts']
                })
            );
            await writeFile(
                path.join(projectRoot, 'sample.mcode'),
                `module sample
version v1
gateways {
  echo(value: Any): Any
}
query passThrough(input: Any): { output: Any } {
  set output: Any
}
`
            );

            const loaded = await loadMetacodePaths([projectRoot]);
            assert.equal(loaded.modules.length, 1);
            assert.equal(loaded.diagnostics.filter((d) => d.severity === 1).length, 0);
            await generateProject({ projectRoot, modules: loaded.modules });

            const gateways = await readFile(
                path.join(projectRoot, 'src/generated/sample/sampleGateways.ts'),
                'utf8'
            );
            assert.match(gateways, /echo\(value: unknown\): Promise<unknown>/);
            assert.doesNotMatch(gateways, /\bany\b/);

            const types = await readFile(
                path.join(projectRoot, 'src/generated/sample/sampleTypes.ts'),
                'utf8'
            );
            assert.match(types, /input: unknown/);
            assert.match(types, /output\?: unknown/);
            assert.doesNotMatch(types, /\bany\b/);

            await execFileAsync(process.execPath, [tscBin, '-p', projectRoot], {
                cwd: projectRoot
            });
        } finally {
            await rm(projectRoot, { recursive: true, force: true });
        }
    });
});
