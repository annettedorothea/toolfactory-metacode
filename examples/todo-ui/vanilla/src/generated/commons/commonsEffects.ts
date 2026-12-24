import type { AuthSession, CatchError } from './commonsTypes.js';

export interface CommonsEffects {
    setRoute(args: { categoryId: string; categoryName: string; filter: string }): Promise<void>
    setError(args: { error: CatchError }): Promise<void>
    unsetError(): Promise<void>
    applySession(args: { session: AuthSession }): Promise<void>
    clearSession(): Promise<void>
}
