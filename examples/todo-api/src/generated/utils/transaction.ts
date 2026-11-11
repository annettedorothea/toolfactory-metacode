export type Transaction = {
    run<T>(fn: () => Promise<T>): Promise<T>
};
