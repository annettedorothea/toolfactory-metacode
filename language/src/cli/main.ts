#!/usr/bin/env node
import path from 'node:path';
import { generateProject } from '../generator/generate.js';
import { initProject, resolveInitOptions } from './init.js';
import { hasErrors, loadMetacodePaths } from './load.js';

async function main(): Promise<void> {
    const args = process.argv.slice(2);
    const command = args[0];
    if (command === 'init') {
        const options = await resolveInitOptions(args.slice(1));
        await initProject(options);
        console.log(`Created ${options.name} in ${options.dir}`);
        console.log('Next: cd into the directory, npm run setup, npm run start');
        return;
    }
    if (command !== 'check' && command !== 'generate') {
        printHelp();
        process.exit(command ? 1 : 0);
        return;
    }

    const { inputs, outDir } = parseArgs(args.slice(1));
    if (inputs.length === 0) {
        console.error('Missing path to project directory.');
        printHelp();
        process.exit(1);
        return;
    }
    if (outDir !== undefined && inputs.length > 1) {
        console.error('--out cannot be used with multiple project directories.');
        process.exit(1);
        return;
    }

    let totalModules = 0;
    for (const input of inputs) {
        const loaded = await loadMetacodePaths([input]);
        for (const d of loaded.diagnostics) {
            const level = d.severity === 1 ? 'error' : 'warning';
            console.error(`${level}: ${d.uri}: ${d.message}`);
        }
        if (hasErrors(loaded.diagnostics)) {
            process.exit(1);
            return;
        }
        totalModules += loaded.modules.length;

        if (command === 'check') {
            continue;
        }

        const projectRoot = path.resolve(outDir ?? loaded.projectRoots[0]!);
        const result = await generateProject({
            projectRoot,
            modules: loaded.modules,
            api: loaded.api,
            uis: loaded.uis
        });
        console.log(`Generated ${result.written.length} file(s) into ${projectRoot}`);
        if (result.skippedHandwritten.length > 0) {
            console.log(`Kept ${result.skippedHandwritten.length} existing handwritten file(s)`);
        }
    }

    if (command === 'check') {
        console.log(`OK (${totalModules} module(s))`);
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

function printHelp(): void {
    console.log(`Usage:
  metacode init [--name <name>] [--dir <dir>]
  metacode check <projectDir>
  metacode generate <projectDir> [--out <projectRoot>]

init writes a health skeleton (API + MCP + Vanilla UI). Without flags it asks for name and directory.
<projectDir> must be a directory containing *.mcode files (not a single .mcode file).
generate writes src/generated/** (always) and src/<module>/*Functions.ts (only if missing).
If the directory contains a .api file, generate also writes the HTTP router.
If the directory contains .ui files, generate writes Vanilla binder, preview, view, and queries. Paths come from metacode.config.json (uiBind, uiPreview) or default to src/ui/generated/{bindUi,preview,view,queries}.ts. Each .ui file declares reads in state { }. Widget defaults and form layouts are written only if missing.
OpenAPI YAML, HTTP client, Dev MCP catalog, and UI catalog JSON are written only when metacode.config.json sets openapi, client, devMcpCatalog, and/or uiCatalog. Copy metacode.config.example.json to metacode.config.json if you have a template; generate does not read the example file. Paths are relative to the project root; the parent directory must already exist. The HTTP client and UI artefacts are written only when the path sits in a browser project (tsconfig lib includes DOM).
All artefacts are emitted from templates — nothing is copied from disk.`);
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
});
