export type AdapterMode = 'stdio' | 'public' | 'passthrough' | 'oauth';

export type CredentialRequest = {
    headers?: Record<string, string | string[] | undefined>;
};

export type CredentialSource = {
    read(request?: CredentialRequest): string | undefined;
};

export function envCredentialSource(envKey: string | undefined): CredentialSource {
    return {
        read() {
            if (!envKey) {
                return undefined;
            }
            return process.env[envKey]?.trim() || undefined;
        }
    };
}

export function noneCredentialSource(): CredentialSource {
    return {
        read() {
            return undefined;
        }
    };
}

export function headerCredentialSource(
    headerName: string,
    fallbackEnvKey?: string
): CredentialSource {
    const normalized = headerName.toLowerCase();
    return {
        read(request) {
            const raw = request?.headers?.[normalized] ?? request?.headers?.[headerName];
            const value = Array.isArray(raw) ? raw[0] : raw;
            if (typeof value === 'string' && value.trim().length > 0) {
                return value.trim();
            }
            if (fallbackEnvKey) {
                return process.env[fallbackEnvKey]?.trim() || undefined;
            }
            return undefined;
        }
    };
}

const BEARER = /^Bearer\s+(.+)$/i;

function readHeader(request: CredentialRequest | undefined, name: string): string | undefined {
    const raw = request?.headers?.[name.toLowerCase()] ?? request?.headers?.[name];
    const value = Array.isArray(raw) ? raw[0] : raw;
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

export function hasBearerCredential(request?: CredentialRequest): boolean {
    const value = readHeader(request, 'authorization');
    return value !== undefined && BEARER.test(value);
}

export function bearerCredentialSource(fallbackEnvKey?: string): CredentialSource {
    return {
        read(request) {
            const match = readHeader(request, 'authorization')?.match(BEARER);
            if (match) {
                return match[1].trim();
            }
            return fallbackEnvKey ? process.env[fallbackEnvKey]?.trim() || undefined : undefined;
        }
    };
}

export function credentialSourceForMode(
    mode: AdapterMode,
    options: { authEnvKey?: string; authHeader?: string }
): CredentialSource {
    switch (mode) {
        case 'stdio':
            return envCredentialSource(options.authEnvKey);
        case 'public':
            return noneCredentialSource();
        case 'passthrough':
            return headerCredentialSource(options.authHeader ?? 'x-api-token', options.authEnvKey);
        case 'oauth':
            return bearerCredentialSource(options.authEnvKey);
    }
}
