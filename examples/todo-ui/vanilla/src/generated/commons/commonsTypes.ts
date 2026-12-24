import type { Category as CategoriesCategory } from '../categories/categoriesTypes.js';

export type AuthSession = {
    customerId: string
    role: string
    token: string
};

export type ErrorLookup = {
    error?: CatchError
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

export type InitBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryName: string
    filter: string
};

export type InitOutcome = 'success';

export type LoadAppBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryName: string
    filter: string
};

export type LoadAppOutcome = 'success';

export type ChangeFilterBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    filter: string
    categoryId?: string
    categoryName?: string
};

export type ChangeFilterOutcome = 'success';

export type SelectCategoryBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId: string
    category?: CategoriesCategory
    categoryName?: string
    filter?: string
};

export type SelectCategoryOutcome = 'success';

export type StartLoginBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    started?: boolean
    error?: CatchError
};

export type StartLoginOutcome = 'success';

export type CompleteLoginBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    search: string
    session?: AuthSession
    categoryName?: string
    filter?: string
    error?: CatchError
};

export type CompleteLoginOutcome = 'success';

export type LogoutBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryName?: string
    filter?: string
};

export type LogoutOutcome = 'success';

export type ShowErrorBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    error: CatchError
};

export type ShowErrorOutcome = 'success';

export type ClearErrorBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
};

export type ClearErrorOutcome = 'success';

export type RouteViewBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    categoryId?: string
    categoryName?: string
    filter?: string
};

export type ShellViewBag = {
    id: string
    timestamp: string
    bagVersion: string
    credential?: string
    loading?: boolean
    found?: ErrorLookup
    error?: CatchError
    loggedIn?: boolean
    customerId?: string
    role?: string
    sessionLabel?: string
};
