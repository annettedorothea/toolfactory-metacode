import { button } from '../widgets/button.js';

export function login(
    args: {
        class?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return button({
        'data-ui': 'login',
        label: 'Login',
        class: args.class ?? 'session-login'
    });
}
