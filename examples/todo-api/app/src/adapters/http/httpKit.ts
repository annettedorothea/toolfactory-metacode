import http from 'node:http';

export function corsHeaders(): Record<string, string> {
    return {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'content-type, x-api-key, authorization'
    };
}

export function sendText(res: http.ServerResponse, status: number, text: string): void {
    res.writeHead(status, {
        ...corsHeaders(),
        'content-type': 'text/plain; charset=utf-8'
    });
    res.end(text);
}

export function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
    res.writeHead(status, {
        ...corsHeaders(),
        'content-type': 'application/json; charset=utf-8'
    });
    res.end(JSON.stringify(body));
}

export function sendEmpty(res: http.ServerResponse, status = 200): void {
    res.writeHead(status, corsHeaders());
    res.end();
}

export function header(req: http.IncomingMessage, name: string): string | undefined {
    const value = req.headers[name];
    if (typeof value === 'string') {
        return value;
    }
    if (Array.isArray(value) && typeof value[0] === 'string') {
        return value[0];
    }
    return undefined;
}

export function callOptions(
    url: URL,
    req: http.IncomingMessage
): { id?: string; credential?: string } {
    const options: { id?: string; credential?: string } = {};
    const uuid = url.searchParams.get('uuid');
    if (typeof uuid === 'string' && uuid.length > 0) {
        options.id = uuid;
    }
    const apiKey = header(req, 'x-api-key')?.trim();
    if (typeof apiKey === 'string' && apiKey.length > 0) {
        options.credential = apiKey;
    } else {
        const authorization = header(req, 'authorization');
        const bearer =
            typeof authorization === 'string' ? /^Bearer\s+(.+)$/i.exec(authorization) : null;
        if (bearer?.[1]) {
            options.credential = bearer[1].trim();
        }
    }
    return options;
}

async function readRawBody(req: http.IncomingMessage): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
        chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    return Buffer.concat(chunks);
}

export async function readJsonBody<T extends object>(
    req: http.IncomingMessage,
    res: http.ServerResponse
): Promise<{ ok: true; body: T } | { ok: false }> {
    let body: unknown;
    try {
        const raw = await readRawBody(req);
        body = raw.length === 0 ? undefined : JSON.parse(raw.toString('utf8'));
    } catch {
        sendText(res, 400, 'invalid JSON');
        return { ok: false };
    }
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
        sendText(res, 400, 'payload must not be null');
        return { ok: false };
    }
    return { ok: true, body: body as T };
}
