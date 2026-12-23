import { checkbox } from '../widgets/checkbox.js';

export function toggleAll(args: { checked?: boolean; class?: string } = {}): string {
    return checkbox({
        'data-ui': 'toggleAll',
        checked: args.checked,
        class: args.class ?? 'toggle-all',
        'aria-label': 'Mark all as complete'
    });
}
