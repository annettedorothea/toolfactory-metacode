import { randomUUID } from 'node:crypto';
import type { Runtime } from '../generated/utils/runtime.js';

export function createNodeRuntime(): Runtime {
    return {
        uuid: () => randomUUID(),
        now: () => new Date().toISOString()
    };
}
