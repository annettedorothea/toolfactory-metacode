import type { TodoGateways } from '../../generated/todo/todoGateways.js';
import type { Translation } from '../../generated/todo/todoTypes.js';

export function createPassthroughTodoGateways(): TodoGateways {
    return {
        async translateToGerman(description) {
            return { translatedText: description };
        }
    };
}

export function createTodoGateways(): TodoGateways {
    return {
        async translateToGerman(description) {
            return translateWithMyMemory(description);
        }
    };
}

async function translateWithMyMemory(description: string): Promise<Translation> {
    const url =
        'https://api.mymemory.translated.net/get?q=' +
        encodeURIComponent(description) +
        '&langpair=en|de';
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error(`translateToGerman failed: HTTP ${res.status}`);
    }
    const body = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
    };
    const translatedText = body.responseData?.translatedText;
    if (typeof translatedText !== 'string' || translatedText.length === 0) {
        throw new Error('translateToGerman failed: empty translation');
    }
    return { translatedText };
}
