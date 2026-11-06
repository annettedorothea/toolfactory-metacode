import { randomUUID } from 'node:crypto';
import type { Runtime } from '../generated/utils/runtime.js';

export function uuid(): string {
    return randomUUID();
}

export function now(): string {
    return new Date().toISOString();
}

export function createNodeRuntime(): Runtime {
    return { uuid, now };
}
