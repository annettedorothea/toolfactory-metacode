export type HttpRequest = {
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    path: string;
    query?: Record<string, string | number | boolean | undefined>;
    headers?: Record<string, string>;
    body?: unknown;
};

export type ExecuteHttpOptions = {
    baseUrl: string;
    request: HttpRequest;
};

export async function executeHttp(options: ExecuteHttpOptions): Promise<unknown> {
    const base = options.baseUrl.endsWith('/') ? options.baseUrl.slice(0, -1) : options.baseUrl;
    const url = new URL(base + options.request.path);
    if (options.request.query) {
        for (const [key, value] of Object.entries(options.request.query)) {
            if (value !== undefined) {
                url.searchParams.set(key, String(value));
            }
        }
    }

    const headers: Record<string, string> = {
        ...(options.request.headers ?? {})
    };
    const init: RequestInit = {
        method: options.request.method,
        headers
    };
    if (options.request.body !== undefined && options.request.method !== 'GET') {
        headers['content-type'] = headers['content-type'] ?? 'application/json';
        init.body = JSON.stringify(options.request.body);
    }

    const response = await fetch(url, init);
    if (!response.ok) {
        const snippet = (await response.text()).slice(0, 512);
        throw new Error(
            `HTTP ${response.status} ${options.request.method} ${options.request.path}` +
                (snippet ? `: ${snippet}` : '')
        );
    }

    const text = await response.text();
    if (text.length === 0) {
        return undefined;
    }
    try {
        return JSON.parse(text) as unknown;
    } catch {
        return text;
    }
}
