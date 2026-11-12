export type Transaction = {
    run<T>(key: string, fn: () => Promise<T>): Promise<T>
};
