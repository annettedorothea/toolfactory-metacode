import type { AuthSession } from './commonsTypes.js';

export interface CommonsGateways {
    beginOauthLogin(): Promise<boolean>
    completeOauthCallback(search: string): Promise<AuthSession>
}
