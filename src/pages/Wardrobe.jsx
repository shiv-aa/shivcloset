
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import SearchBar from "../components/common/SearchBar";
import CategoryFilter from "../components/wardrobe/CategoryFilter";
import ItemGrid from "../components/wardrobe/ItemGrid";
import Modal from "../components/common/Modal";
import ItemForm from "../components/wardrobe/ItemForm";
import "../styles/wardrobe.css";

export default function Wardrobe({
  items,
  initialCategory = "all",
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
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [editingItem, setEditingItem] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const filteredItems = useMemo(() => {
    const selectedCategory = categories.find(
      (entry) => entry.id === category
    );

    return items.filter((item) => {
      const matchesCategory =
        category === "all" ||
        String(item.categoryId) === category ||
        (selectedCategory && item.category === selectedCategory.name);

      const term = search.toLowerCase();
      const matchesSearch = [
        item.name,
        item.category,
        item.subcategory,
        item.description,
      ].some((value) => value?.toLowerCase().includes(term));

      return matchesCategory && matchesSearch;
    });
  }, [items, category, categories, search]);

  function openAdd() {
    onAddItem();
  }

  function openEdit(item) {
    setEditingItem(item);
    setModalOpen(true);
  }

  async function saveItem(data, photos, onProgress) {
    await onSave(
      editingItem ? { ...data, id: editingItem.id } : data,
      photos,
      onProgress
    );
    setModalOpen(false);
    setEditingItem(null);
  }

  async function deleteItem(id) {
    if (window.confirm("Are you sure you want to delete this item?")) {
      await onDelete(id);
    }
  }

  return (
    <div className="wardrobe-page">
      <div className="wardrobe-heading">
        <div>
          <span className="eyebrow">YOUR COLLECTION</span>
          <h1>My Wardrobe</h1>
          <p>{filteredItems.length} items in your collection</p>
        </div>

        <button className="add-item-button" onClick={openAdd}>
          <Plus size={18} /> Add Item
        </button>
      </div>

      {saveMessage && (
        <p className="save-confirmation" role="status">{saveMessage}</p>
      )}
      {itemsError && (
        <div className="data-error" role="alert">
          <span>{itemsError}</span>
          <button className="category-retry" onClick={onRetryItems}>
            Retry
          </button>
        </div>
      )}

      <SearchBar value={search} onChange={setSearch} />

      <CategoryFilter
        selected={category}
        onSelect={setCategory}
        categories={categories}
        categoriesLoading={categoriesLoading}
        categoriesError={categoriesError}
        onRetry={onRetry}
      />

      <ItemGrid
        items={filteredItems}
        onEdit={openEdit}
        onDelete={deleteItem}
        loading={itemsLoading}
      />

      {modalOpen && (
        <Modal
          title={editingItem ? "Edit Item" : "Add New Item"}
          onClose={() => setModalOpen(false)}
        >
          <ItemForm
            key={editingItem?.id || "new"}
            initialItem={editingItem}
            categories={categories}
            onSave={saveItem}
            onCancel={() => setModalOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
}
