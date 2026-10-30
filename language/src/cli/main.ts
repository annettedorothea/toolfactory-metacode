#!/usr/bin/env node
import path from 'node:path';
import { generateProject } from '../generator/generate.js';
import { hasErrors, loadMetacodePaths } from './load.js';

async function main(): Promise<void> {
    const args = process.argv.slice(2);
    const command = args[0];
    if (command !== 'check' && command !== 'generate') {
        printHelp();
        process.exit(command ? 1 : 0);
        return;
    }

    const { inputs, outDir } = parseArgs(args.slice(1));
    if (inputs.length === 0) {
        console.error('Missing path to .mcode file or directory.');
        printHelp();
        process.exit(1);
        return;
    }

    const loaded = await loadMetacodePaths(inputs);
    for (const d of loaded.diagnostics) {
        const level = d.severity === 1 ? 'error' : 'warning';
        console.error(`${level}: ${d.uri}: ${d.message}`);
    }
    if (hasErrors(loaded.diagnostics)) {
        process.exit(1);
        return;
    }

    if (command === 'check') {
        console.log(`OK (${loaded.modules.length} module(s))`);
        return;
    }

    const projectRoot = path.resolve(outDir ?? defaultProjectRoot(inputs[0]!));
    const result = await generateProject({ projectRoot, modules: loaded.modules });
    console.log(`Generated ${result.written.length} file(s) into ${projectRoot}`);
    if (result.skippedHandwritten.length > 0) {
        console.log(`Kept ${result.skippedHandwritten.length} existing handwritten file(s)`);
    }
}

function parseArgs(args: string[]): { inputs: string[]; outDir?: string } {
    const inputs: string[] = [];
    let outDir: string | undefined;
    for (let i = 0; i < args.length; i++) {
        const arg = args[i]!;
        if (arg === '--out' || arg === '-o') {
            outDir = args[++i];
            continue;
        }
        inputs.push(arg);
    }
    return { inputs, outDir };
}

function defaultProjectRoot(input: string): string {
    const resolved = path.resolve(input);
    return resolved.endsWith('.mcode') ? path.dirname(resolved) : resolved;
}

function printHelp(): void {
    console.log(`Usage:
  metacode check <file-or-dir>
  metacode generate <file-or-dir> [--out <projectRoot>]

generate writes src/generated/** (always) and src/<module>/*Functions.ts (only if missing).
All artefacts are emitted from templates — nothing is copied from disk.`);
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
});
