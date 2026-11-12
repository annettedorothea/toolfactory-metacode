import type { Runtime } from '../generated/utils/runtime.js';

export function uuid(): string {
    return crypto.randomUUID();
}

export function now(): string {
    return new Date().toISOString();
}

export function createBrowserRuntime(): Runtime {
    return { uuid, now };
}
