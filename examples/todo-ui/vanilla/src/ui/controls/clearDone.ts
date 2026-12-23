import { button } from '../widgets/button.js';

export function clearDone(args: { class?: string } = {}): string {
    return button({
        'data-ui': 'clearDone',
        label: 'Clear completed',
        class: args.class ?? 'clear-completed'
    });
}
