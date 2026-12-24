import { button } from '../widgets/button.js';

export function logout(
    args: {
        class?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return button({
        'data-ui': 'logout',
        label: 'Logout',
        class: args.class ?? 'session-logout'
    });
}
