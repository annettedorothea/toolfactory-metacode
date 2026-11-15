export type BagAuto = {
    id: string
    timestamp: string
    credential?: string
};

export const BAG_VERSION = 'v1';

export type LogBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    description: string
};

export type LogOutcome = 'success';
