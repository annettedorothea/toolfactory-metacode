export interface CategoriesLookups {
    categoryDraft(): Promise<string>
    editingCategoryId(): Promise<string>
    editedCategoryName(): Promise<string>
}
