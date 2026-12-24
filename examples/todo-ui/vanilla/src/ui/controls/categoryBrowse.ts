import { escapeAttr, openTag } from '../widgets/attrs.js';

export function categoryBrowse(
    args: {
        item?: Record<string, unknown>;
        views?: Record<string, Record<string, unknown>>;
        class?: string;
        label?: string;
    } = {}
): string {
    const item = args.item ?? {};
    const text = args.label != null ? String(args.label) : String(item.name ?? '');
    const currentId = String(args.views?.categoryView?.categoryId ?? '');
    const selected = String(item.categoryId ?? '') === currentId;
    const base = args.class ?? 'category-link';
    return `${openTag('div', {
        'data-ui': 'categoryBrowse',
        class: selected ? `${base} selected` : base
    })}>${escapeAttr(text)}</div>`;
}
