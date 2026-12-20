export function stringifyYaml(value: unknown): string {
    return `${emit(value, 0)}\n`;
}

function emit(value: unknown, indent: number): string {
    if (value === null || value === undefined) {
        return 'null';
    }
    if (typeof value === 'boolean' || typeof value === 'number') {
        return String(value);
    }
    if (typeof value === 'string') {
        return emitString(value, indent);
    }
    if (Array.isArray(value)) {
        if (value.length === 0) {
            return '[]';
        }
        return value
            .map((entry) => {
                const rendered = emit(entry, 0);
                const lines = rendered.split('\n');
                return lines
                    .map((line, index) =>
                        index === 0 ? `${pad(indent)}- ${line}` : `${pad(indent)}  ${line}`
                    )
                    .join('\n');
            })
            .join('\n');
    }
    if (typeof value === 'object') {
        const entries = Object.entries(value as Record<string, unknown>).filter(
            ([, entry]) => entry !== undefined
        );
        if (entries.length === 0) {
            return '{}';
        }
        return entries
            .map(([key, entry]) => {
                const renderedKey = emitKey(key);
                if (typeof entry === 'string' && entry.includes('\n')) {
                    return `${pad(indent)}${renderedKey}: ${emitString(entry, indent)}`;
                }
                if (isScalar(entry) || isEmptyCollection(entry)) {
                    return `${pad(indent)}${renderedKey}: ${emit(entry, 0)}`;
                }
                return `${pad(indent)}${renderedKey}:\n${emit(entry, indent + 4)}`;
            })
            .join('\n');
    }
    return JSON.stringify(value);
}

function emitKey(key: string): string {
    if (/^[A-Za-z_$/][A-Za-z0-9_$/.-]*$/.test(key)) {
        return key;
    }
    if (/^[0-9]+$/.test(key)) {
        return `'${key}'`;
    }
    return `'${key.replace(/'/g, "''")}'`;
}

function emitString(value: string, indent: number): string {
    if (value.includes('\n')) {
        const body = value.endsWith('\n') ? value.slice(0, -1) : value;
        const lines = body.split('\n').map((line) => `${pad(indent + 4)}${line}`);
        return `|-\n${lines.join('\n')}`;
    }
    if (value.length === 0 || needsQuotes(value)) {
        return `'${value.replace(/'/g, "''")}'`;
    }
    return value;
}

function needsQuotes(value: string): boolean {
    return (
        value !== value.trim() ||
        value.startsWith('#') ||
        /[:{}[\],&*?|<>=!%@`]/.test(value) ||
        /^(true|false|null|~|-)$/i.test(value) ||
        /^[-+]?\d+(\.\d+)?$/.test(value) ||
        value.includes('.')
    );
}

function isScalar(value: unknown): boolean {
    return (
        value === null ||
        value === undefined ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
    );
}

function isEmptyCollection(value: unknown): boolean {
    if (Array.isArray(value)) {
        return value.length === 0;
    }
    return typeof value === 'object' && value !== null && Object.keys(value).length === 0;
}

function pad(indent: number): string {
    return ' '.repeat(indent);
}
