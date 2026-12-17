
import Wardrobe from "./Wardrobe";

export default function CategoryPage({
  items,
  categoryId,
  categories,
  categoriesLoading,
  categoriesError,
  onRetry,
  onAddItem,
  itemsLoading,
  itemsError,
  onRetryItems,
  saveMessage,
  onSave,
  onDelete,
}) {
  return (
    <Wardrobe
      items={items}
      initialCategory={categoryId}
      categories={categories}
      categoriesLoading={categoriesLoading}
      categoriesError={categoriesError}
      onRetry={onRetry}
      onAddItem={onAddItem}
      itemsLoading={itemsLoading}
      itemsError={itemsError}
      onRetryItems={onRetryItems}
      saveMessage={saveMessage}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
}
