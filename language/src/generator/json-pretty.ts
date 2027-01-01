const PRINT_WIDTH = 100;
const INDENT_SIZE = 4;

export function formatGeneratedJson(value: unknown): string {
    return `${printJson(value, 0, 0)}\n`;
}

function printJson(value: unknown, indent: number, column: number): string {
    if (value === null || typeof value !== 'object') {
        return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
        return printArray(value, indent, column);
    }
    return printObject(value as Record<string, unknown>, indent);
}

function printArray(value: unknown[], indent: number, column: number): string {
    if (value.length === 0) {
        return '[]';
    }
    if (value.every(isJsonPrimitive)) {
        const inline = `[${value.map((item) => JSON.stringify(item)).join(', ')}]`;
        if (column + inline.length <= PRINT_WIDTH) {
            return inline;
        }
    }
    const pad = indentText(indent);
    const inner = indentText(indent + 1);
    const items = value.map((item) => `${inner}${printJson(item, indent + 1, inner.length)}`);
    return `[\n${items.join(',\n')}\n${pad}]`;
}

function printObject(value: Record<string, unknown>, indent: number): string {
    const keys = Object.keys(value);
    if (keys.length === 0) {
        return '{}';
    }
    const pad = indentText(indent);
    const inner = indentText(indent + 1);
    const props = keys.map((key) => {
        const prefix = `${inner}${JSON.stringify(key)}: `;
        return `${prefix}${printJson(value[key], indent + 1, prefix.length)}`;
    });
    return `{\n${props.join(',\n')}\n${pad}}`;
}

function indentText(indent: number): string {
    return ' '.repeat(indent * INDENT_SIZE);
}

function isJsonPrimitive(value: unknown): boolean {
    return value === null || typeof value !== 'object';
}
