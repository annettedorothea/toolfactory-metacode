import {
    idpBaseUrl,
    oauthClientId,
    oauthRedirectUri,
    oauthScope,
    STORAGE_TOKEN_KEY
} from '../config.js';
import type { AuthSession } from '../generated/commons/commonsTypes.js';

const PKCE_VERIFIER_KEY = 'todo_pkce_verifier';
const OAUTH_STATE_KEY = 'todo_oauth_state';
const OAUTH_RETURN_KEY = 'todo_oauth_return';

function base64Url(bytes: ArrayBuffer | Uint8Array): string {
    const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let binary = '';
    for (const b of view) {
        binary += String.fromCharCode(b);
    }
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/u, '');
}

function randomString(byteLength: number): string {
    const bytes = new Uint8Array(byteLength);
    crypto.getRandomValues(bytes);
    return base64Url(bytes);
}

async function sha256Base64Url(value: string): Promise<string> {
    const data = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return base64Url(digest);
}

export function decodeClaims(token: string): {
    customerId?: string;
    role?: string;
    token_use?: string;
} {
    const parts = token.split('.');
    if (parts.length < 2) {
        return {};
    }
    try {
        let b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4 !== 0) {
            b64 += '=';
        }
        return JSON.parse(atob(b64)) as { customerId?: string; role?: string; token_use?: string };
    } catch {
        return {};
    }
}

function currentReturnUrl(): string {
    const path = `${window.location.pathname}${window.location.search}`;
    if (
        !path.startsWith('/') ||
        path.startsWith('//') ||
        window.location.pathname === '/callback'
    ) {
        return '/';
    }
    return path;
}

export function takeOauthReturnUrl(): string {
    const stored = sessionStorage.getItem(OAUTH_RETURN_KEY);
    sessionStorage.removeItem(OAUTH_RETURN_KEY);
    if (!stored || !stored.startsWith('/') || stored.startsWith('//')) {
        return '/';
    }
    return stored;
}

export async function beginOauthLogin(): Promise<boolean> {
    const verifier = randomString(32);
    const state = randomString(16);
    const challenge = await sha256Base64Url(verifier);
    sessionStorage.setItem(PKCE_VERIFIER_KEY, verifier);
    sessionStorage.setItem(OAUTH_STATE_KEY, state);
    sessionStorage.setItem(OAUTH_RETURN_KEY, currentReturnUrl());

    const url = new URL(`${idpBaseUrl}/authorize`);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', oauthClientId);
    url.searchParams.set('redirect_uri', oauthRedirectUri);
    url.searchParams.set('code_challenge', challenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('state', state);
    url.searchParams.set('scope', oauthScope);
    window.location.assign(url.toString());
    return true;
}

async function exchangeCode(code: string, verifier: string): Promise<string> {
    const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: oauthRedirectUri,
        client_id: oauthClientId,
        code_verifier: verifier
    });
    const res = await fetch(`${idpBaseUrl}/token`, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body
    });
    if (!res.ok) {
        throw new Error(`token exchange failed: ${res.status}`);
    }
    const json = (await res.json()) as { access_token?: string };
    if (!json.access_token) {
        throw new Error('token response missing access_token');
    }
    return json.access_token;
}

async function exchangePortalToken(idpToken: string): Promise<string> {
    const res = await fetch(`${idpBaseUrl}/portal/token-exchange`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${idpToken}` }
    });
    if (!res.ok) {
        throw new Error(`portal exchange failed: ${res.status}`);
    }
    const json = (await res.json()) as { access_token?: string };
    if (!json.access_token) {
        throw new Error('portal response missing access_token');
    }
    return json.access_token;
}

export async function completeOauthCallback(search: string): Promise<AuthSession> {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const code = params.get('code');
    const state = params.get('state');
    const expectedState = sessionStorage.getItem(OAUTH_STATE_KEY);
    const verifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
    sessionStorage.removeItem(OAUTH_STATE_KEY);
    sessionStorage.removeItem(PKCE_VERIFIER_KEY);

    if (!code || !verifier) {
        throw new Error('missing code or pkce verifier');
    }
    if (!state || !expectedState || state !== expectedState) {
        throw new Error('oauth state mismatch');
    }

    let access = await exchangeCode(code, verifier);
    if (String(decodeClaims(access).token_use ?? '') === 'idp') {
        access = await exchangePortalToken(access);
    }
    localStorage.setItem(STORAGE_TOKEN_KEY, access);
    const claims = decodeClaims(access);
    if (!claims.customerId) {
        throw new Error('token missing customerId');
    }
    return {
        customerId: String(claims.customerId),
        role: String(claims.role ?? 'user'),
        token: access
    };
}
