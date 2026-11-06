#!/usr/bin/env node
import { runAdapter } from './main.js';

runAdapter(['--mode', 'stdio', ...process.argv.slice(2)]).catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
});
