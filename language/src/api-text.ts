export function unquoteApiString(value: string): string {
    if (value.startsWith("'''") && value.endsWith("'''") && value.length >= 6) {
        return dedentBlock(value.slice(3, -3));
    }
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
        return value
            .slice(1, -1)
            .replace(/\\n/g, '\n')
            .replace(/\\r/g, '\r')
            .replace(/\\t/g, '\t')
            .replace(/\\"/g, '"')
            .replace(/\\\\/g, '\\');
    }
    if (value.includes('\n')) {
        return dedentBlock(value);
    }
    return value;
}

function dedentBlock(value: string): string {
    const trimmed = value.replace(/^\n/, '').replace(/\n[ \t]*$/, '');
    const lines = trimmed.split('\n');
    const indents = lines
        .filter((line) => line.trim().length > 0)
        .map((line) => line.match(/^[ \t]*/)?.[0].length ?? 0);
    const min = indents.length > 0 ? Math.min(...indents) : 0;
    return lines.map((line) => line.slice(min)).join('\n');
}

export function apiString(value: string | undefined): string | undefined {
    return value === undefined ? undefined : unquoteApiString(value);
}
