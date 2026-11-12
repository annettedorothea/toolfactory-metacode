export type Runtime = {
    uuid: () => string
    now: () => string
};

export type SimulationFlag = {
    simulation: boolean
};

export type DevExecuteFlag = {
    devExecute: boolean
};
