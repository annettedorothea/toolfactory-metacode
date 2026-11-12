export interface CommonsEffects {
    setRoute(args: { categoryId: string; categoryName: string; filter: string }): Promise<void>
}
