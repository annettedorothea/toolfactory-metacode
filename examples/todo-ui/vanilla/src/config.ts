export const STORAGE_TOKEN_KEY = 'todo_access_token';

export const idpBaseUrl = (
    import.meta.env.VITE_TODO_OAUTH_IDP_URL || 'http://127.0.0.1:3060'
).replace(/\/$/, '');

export const uiOrigin = (
    import.meta.env.VITE_TODO_UI_ORIGIN ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:5183')
).replace(/\/$/, '');

export const oauthClientId = 'mcp-demo-local';
export const oauthRedirectUri = `${uiOrigin}/callback`;
export const oauthScope = 'todo';
