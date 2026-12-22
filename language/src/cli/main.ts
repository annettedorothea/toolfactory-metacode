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
            ui: loaded.ui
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
  metacode check <projectDir>
  metacode generate <projectDir> [--out <projectRoot>]

<projectDir> must be a directory containing *.mcode files (not a single .mcode file).
generate writes src/generated/** (always) and src/<module>/*Functions.ts (only if missing).
If the directory contains a .api file, generate also writes the HTTP router.
If the directory contains a .ui file, generate writes Vanilla controls, binder, preview, and view. Paths come from metacode.config.json (uiControls, uiBind, uiPreview) or default to src/ui/generated/{controls,bindUi,preview,view}.ts. Widget defaults, form layouts, and src/ui/uikit.css are written only if missing.
OpenAPI YAML, HTTP client, and Dev MCP catalog are written only when metacode.config.json sets openapi, client, and/or devMcpCatalog. Copy metacode.config.example.json to metacode.config.json if you have a template; generate does not read the example file. Paths are relative to the project root; the parent directory must already exist. The HTTP client and UI artefacts are written only when the path sits in a browser project (tsconfig lib includes DOM).
All artefacts are emitted from templates — nothing is copied from disk.`);
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
});
