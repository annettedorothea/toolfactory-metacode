export interface Transaction {
    begin(): void | Promise<void>
    commit(): void | Promise<void>
    rollback(): void | Promise<void>
}
