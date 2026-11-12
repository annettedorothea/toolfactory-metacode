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

export type BagAuto = {
    id: string
    timestamp: string
};

export const BAG_VERSION = 'v1';

export type ProcessOrderLineBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    orderId: string
    kind: string
    categoryId: string
    amount: number
    total?: CategoryTotal
};

export type ProcessOrderLineBag = ProcessOrderLineBagV1;

export type ProcessOrderLineOutcome = 'purchase' | 'refund' | 'cancel' | 'invalid';

export type NotifyAlertBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    kind: string
    orderId: string
};

export type NotifyAlertBag = NotifyAlertBagV1;

export type NotifyAlertOutcome = 'success';

export type GetProjectionBag = {
    id: string
    timestamp: string
    bagVersion: string
    totals?: CategoryTotal[]
};
