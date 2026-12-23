import { button } from '../widgets/button.js';

export function deleteTodo(args: { class?: string } = {}): string {
    return button({
        'data-ui': 'deleteTodo',
        label: '×',
        class: args.class ?? 'destroy'
    });
}
