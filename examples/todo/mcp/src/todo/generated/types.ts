import type { TodoHttpGateways } from './todoHttpGateways.js';

export type TodoGateways = TodoHttpGateways;

export type CreateCategoryBag = {
    uuid?: string;
    categoryId: string;
    credential?: string;
    result?: unknown;
};

export type CreateTodoBag = {
    uuid?: string;
    description: string;
    categoryId: string;
    credential?: string;
    result?: unknown;
};

export type GetAllTodosBag = {
    categoryId: string;
    uuid?: string;
    credential?: string;
    result?: unknown;
};

export type ToggleTodoBag = {
    id: string;
    uuid?: string;
    credential?: string;
    result?: unknown;
};

export type ToggleAllBag = {
    categoryId: string;
    uuid?: string;
    credential?: string;
    result?: unknown;
};

export type UpdateTodoBag = {
    uuid?: string;
    id: string;
    description: string;
    credential?: string;
    result?: unknown;
};

export type DeleteTodoBag = {
    id: string;
    uuid?: string;
    credential?: string;
    result?: unknown;
};

export type ClearDoneBag = {
    categoryId: string;
    uuid?: string;
    credential?: string;
    result?: unknown;
};
