import { checkbox } from '../widgets/checkbox.js';

export function toggleTodo(args: { checked?: boolean; class?: string } = {}): string {
    return checkbox({
        'data-ui': 'toggleTodo',
        checked: args.checked,
        class: args.class ?? 'toggle'
    });
}
