import { verifyJwt } from '../adapters/auth/jwt.js';
import { denied, unauthenticated, type BagIds } from '../generated/utils/domainError.js';

export type AuthClaims = {
    customerId: string;
    role: string;
};

type CredentialBag = BagIds & { credential?: string };

export function requireClaims(bag: CredentialBag): AuthClaims {
    const token = bag.credential?.trim();
    if (!token) {
        unauthenticated(bag, 'missing_bearer_token');
    }
    const verified = verifyJwt(token);
    if (!verified.ok) {
        unauthenticated(bag, 'invalid_token');
    }
    const tokenUse = String(verified.payload.token_use ?? '').trim();
    if (tokenUse === 'idp') {
        unauthenticated(bag, 'idp_token_not_accepted');
    }
    const customerId = String(verified.payload.customerId ?? '').trim();
    if (!customerId) {
        unauthenticated(bag, 'invalid_token');
    }
    const role = String(verified.payload.role ?? '').trim() || 'user';
    return { customerId, role };
}

export function requireAdmin(bag: CredentialBag): AuthClaims {
    const claims = requireClaims(bag);
    if (claims.role !== 'admin') {
        denied(bag, 'admin_required');
    }
    return claims;
}

export function requireTodoAccess(bag: CredentialBag, assignee: string | undefined): AuthClaims {
    const claims = requireClaims(bag);
    if (claims.role !== 'admin' && assignee !== claims.customerId) {
        denied(bag, 'todo_mismatch');
    }
    return claims;
}

export function assigneeScope(claims: AuthClaims): string {
    return claims.role === 'admin' ? '' : claims.customerId;
}
