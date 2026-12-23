import { button } from '../widgets/button.js';

export function filtersDone(args: { class?: string } = {}): string {
    return button({
        'data-ui': 'filters.done',
        label: 'Completed',
        class: args.class
    });
}
