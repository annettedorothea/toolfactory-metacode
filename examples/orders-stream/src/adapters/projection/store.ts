import type { OrdersEffects } from '../../generated/orders/ordersEffects.js';
import type { OrdersLookups } from '../../generated/orders/ordersLookups.js';
import type { CategoryTotal } from '../../generated/orders/ordersTypes.js';

export type OrderAlert = {
    kind: string;
    orderId: string;
};

export type ProjectionStore = {
    lookups: OrdersLookups;
    effects: OrdersEffects;
    alerts: OrderAlert[];
    totals(): CategoryTotal[];
};

function emptyTotal(categoryId: string): CategoryTotal {
    return {
        categoryId,
        purchaseCount: 0,
        refundCount: 0,
        cancelCount: 0,
        revenue: 0
    };
}

export function createProjectionStore(): ProjectionStore {
    const byCategory = new Map<string, CategoryTotal>();
    const alerts: OrderAlert[] = [];

    function ensure(categoryId: string): CategoryTotal {
        let row = byCategory.get(categoryId);
        if (!row) {
            row = emptyTotal(categoryId);
            byCategory.set(categoryId, row);
        }
        return row;
    }

    const lookups: OrdersLookups = {
        async categoryTotal(categoryId) {
            return byCategory.get(categoryId) ?? emptyTotal(categoryId);
        },
        async allTotals() {
            return [...byCategory.values()].sort((a, b) =>
                a.categoryId.localeCompare(b.categoryId)
            );
        }
    };

    const effects: OrdersEffects = {
        async applyPurchase(args) {
            const row = ensure(args.categoryId);
            row.purchaseCount += 1;
            row.revenue += args.amount;
            return { ...row };
        },
        async applyRefund(args) {
            const row = ensure(args.categoryId);
            row.refundCount += 1;
            row.revenue -= args.amount;
            return { ...row };
        },
        async applyCancel(args) {
            const row = ensure(args.categoryId);
            row.cancelCount += 1;
            return { ...row };
        },
        async recordAlert(args) {
            alerts.push({ kind: args.kind, orderId: args.orderId });
        }
    };

    return {
        lookups,
        effects,
        alerts,
        totals() {
            return [...byCategory.values()].sort((a, b) =>
                a.categoryId.localeCompare(b.categoryId)
            );
        }
    };
}
