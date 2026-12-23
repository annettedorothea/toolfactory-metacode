import { button } from '../widgets/button.js';

export function filtersAll(args: { class?: string } = {}): string {
    return button({
        'data-ui': 'filters.all',
        label: 'All',
        class: args.class
    });
}
