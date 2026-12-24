function peekTokenUse(token: string): string | undefined {
    const parts = token.split('.');
    if (parts.length < 2 || !parts[1]) {
        return undefined;
    }
    try {
        let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4 !== 0) {
            b64 += '=';
        }
        const payload = JSON.parse(Buffer.from(b64, 'base64').toString('utf8')) as {
            token_use?: unknown;
        };
        const use = payload.token_use;
        return typeof use === 'string' ? use.trim() : undefined;
    } catch {
        return undefined;
    }
}

function exchangeUrl(): string {
    const explicit = process.env.TODO_TOKEN_EXCHANGE_URL?.trim();
    if (explicit) {
        return explicit;
    }
    const idp = (process.env.TODO_OAUTH_IDP_URL?.trim() || 'http://127.0.0.1:3060').replace(
        /\/+$/,
        ''
    );
    return `${idp}/portal/token-exchange`;
}

export async function resolveCredential(inbound: string | undefined): Promise<string | undefined> {
    const token = inbound?.trim();
    if (!token) {
        return undefined;
    }
    if (peekTokenUse(token) !== 'idp') {
        return token;
    }

    const response = await fetch(exchangeUrl(), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) {
        const snippet = (await response.text()).slice(0, 256);
        throw new Error(
            `Todo token exchange failed (${response.status})${snippet ? `: ${snippet}` : ''}`
        );
    }
    const body = (await response.json()) as { access_token?: unknown };
    if (typeof body.access_token !== 'string' || body.access_token.trim().length === 0) {
        throw new Error('Todo token exchange returned no access_token');
    }
    return body.access_token.trim();
}
