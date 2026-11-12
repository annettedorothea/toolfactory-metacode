export type BagAuto = {
    id: string
    timestamp: string
};

export const BAG_VERSION = 'v1';

export type LogBag = {
    id: string
    timestamp: string
    bagVersion: string
    description: string
};

export type LogOutcome = 'success';
