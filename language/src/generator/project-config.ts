import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseDevMcpCatalogConfig, type DevMcpCatalogConfig } from './emit-dev-mcp-catalog.js';

export type ProjectConfig = {
    openapi?: string;
    client?: string;
    uiControls?: string;
    uiBind?: string;
    uiPreview?: string;
    devMcpCatalog?: DevMcpCatalogConfig;
};

export async function loadProjectConfig(projectRoot: string): Promise<ProjectConfig> {
    const configPath = path.join(projectRoot, 'metacode.config.json');
    let raw: unknown;
    try {
        raw = JSON.parse(await readFile(configPath, 'utf8'));
    } catch (error) {
        if (isErrnoException(error) && error.code === 'ENOENT') {
            return {};
        }
        throw error;
    }
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new Error('metacode.config.json must be an object');
    }
    const cfg = raw as Record<string, unknown>;
    return {
        openapi: optionalPath(cfg.openapi, 'openapi'),
        client: optionalPath(cfg.client, 'client'),
        uiControls: optionalPath(cfg.uiControls, 'uiControls'),
        uiBind: optionalPath(cfg.uiBind, 'uiBind'),
        uiPreview: optionalPath(cfg.uiPreview, 'uiPreview'),
        devMcpCatalog: parseDevMcpCatalogConfig(raw)
    };
}

function optionalPath(value: unknown, key: string): string | undefined {
    if (value === undefined) {
        return undefined;
    }
    if (typeof value !== 'string' || value.length === 0) {
        throw new Error(`metacode.config.json: ${key} must be a non-empty string path`);
    }
    return value;
}

function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
    return error instanceof Error && 'code' in error;
}
