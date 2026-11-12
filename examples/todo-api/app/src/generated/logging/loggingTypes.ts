export type BagAuto = {
    id: string
    timestamp: string
};

export const BAG_VERSION = 'v1';

export type LogBagV1 = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
};

export type LogBag = LogBagV1;

export type LogOutcome = 'success';
