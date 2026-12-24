export type OrderLine = {
    orderId: string
    kind: string
    categoryId: string
    amount: number
};

export type CategoryTotal = {
    categoryId: string
    purchaseCount: number
    refundCount: number
    cancelCount: number
    revenue: number
};

export type CatchError = {
    message: string
    status?: number
    kind?: string
    code?: string
};

export type BagAuto = {
    id: string
    timestamp: string
    credential?: string
};

export const BAG_VERSION = 'v1';

export type ProcessOrderLineBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    orderId: string
    kind: string
    categoryId: string
    amount: number
    total?: CategoryTotal
};

export type ProcessOrderLineOutcome = 'purchase' | 'refund' | 'cancel' | 'invalid';

export type NotifyAlertBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    kind: string
    orderId: string
};

export type NotifyAlertOutcome = 'success';

export type GetProjectionBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    totals?: CategoryTotal[]
};
