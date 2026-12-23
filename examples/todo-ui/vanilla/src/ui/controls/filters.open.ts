import { button } from '../widgets/button.js';

export function filtersOpen(args: { class?: string } = {}): string {
    return button({
        'data-ui': 'filters.open',
        label: 'Active',
        class: args.class
    });
}
