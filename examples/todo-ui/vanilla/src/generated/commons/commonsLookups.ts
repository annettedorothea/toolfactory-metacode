export interface CommonsLookups {
    categoryId(): Promise<string>
    categoryName(): Promise<string>
    filter(): Promise<string>
    loading(): Promise<boolean>
}
