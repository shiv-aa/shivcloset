
import { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/layout/Sidebar";
import Dashboard from "./pages/Dashboard";
import CategoryPage from "./pages/CategoryPage";
import Modal from "./components/common/Modal";
import ItemForm from "./components/wardrobe/ItemForm";
import useWardrobe from "./hooks/useWardrobe";
import { getCategories } from "./services/categoryService";
import {
  createItemWithPhotos,
  deleteItem,
  getItems,
  updateItemWithPhotos,
} from "./services/itemService";

function errorMessage(error, fallback) {
  return error instanceof Error ? error.message : fallback;
}

function App() {
  const [activeCategory, setActiveCategory] = useState("overview");
  const [modalOpen, setModalOpen] = useState(false);
  const { items, setItems } = useWardrobe();
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [categoryRequest, setCategoryRequest] = useState(0);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsError, setItemsError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const loadCategories = useCallback(() => {
    setCategoriesLoading(true);
    setCategoriesError("");
    setCategoryRequest((request) => request + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    getCategories()
      .then((data) => {
        if (!cancelled) setCategories(data);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Unable to load categories:", error);
        setCategoriesError(
          error instanceof Error ? error.message : "Unable to load categories."
        );
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [categoryRequest]);

  const refreshItems = useCallback(async () => {
    setItemsLoading(true);
    setItemsError("");

    try {
      setItems(await getItems());
      return true;
    } catch (error) {
      console.error("Unable to load wardrobe items:", error);
      setItemsError(errorMessage(error, "Unable to load wardrobe items."));
      return false;
    } finally {
      setItemsLoading(false);
    }
  }, [setItems]);

  useEffect(() => {
    let cancelled = false;

    getItems()
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Unable to load wardrobe items:", error);
        setItemsError(errorMessage(error, "Unable to load wardrobe items."));
      })
      .finally(() => {
        if (!cancelled) setItemsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [setItems]);

  async function saveItem(data, photos, onProgress) {
    setSaveMessage("");
    const savedItem = data.id
      ? await updateItemWithPhotos(data, photos, onProgress)
      : await createItemWithPhotos(data, photos, onProgress);
    onProgress?.({
      message: "Refreshing your wardrobe...",
      completed: 1,
      total: 1,
    });
    const refreshed = await refreshItems();

    if (!refreshed) {
      setItems((previous) =>
        previous.some((item) => item.id === savedItem.id)
          ? previous.map((item) => (item.id === savedItem.id ? savedItem : item))
          : [savedItem, ...previous]
      );
      setSaveMessage(
        "Item saved, but the wardrobe could not refresh. Try refreshing again."
      );
    } else {
      setSaveMessage(data.id ? "Item updated successfully." : "Item added successfully.");
    }

    setModalOpen(false);
  }

  async function handleDeleteItem(itemId) {
    setSaveMessage("");
    try {
      await deleteItem(itemId);
      await refreshItems();
      setSaveMessage("Item deleted successfully.");
      return true;
    } catch (error) {
      console.error("Unable to delete wardrobe item:", error);
      setSaveMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete the item."
      );
      return false;
    }
  }

  function openAddItem() {
    setSaveMessage("");
    setModalOpen(true);
  }

  return (
    <div className="app">
      <Sidebar
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        categories={categories}
        categoriesLoading={categoriesLoading}
        categoriesError={categoriesError}
        onRetry={loadCategories}
      />

      <main className="main-content">
        {activeCategory === "overview" ? (
          <Dashboard
            onAddItem={openAddItem}
            categories={categories}
            categoriesLoading={categoriesLoading}
            categoriesError={categoriesError}
            onRetry={loadCategories}
            onCategorySelect={setActiveCategory}
            items={items}
            itemsLoading={itemsLoading}
            itemsError={itemsError}
            onRetryItems={refreshItems}
            saveMessage={saveMessage}
            onSave={saveItem}
            onDelete={handleDeleteItem}
          />
        ) : (
          <CategoryPage
            key={activeCategory}
            items={items}
            categoryId={activeCategory}
            categories={categories}
            categoriesLoading={categoriesLoading}
            categoriesError={categoriesError}
            onRetry={loadCategories}
            onAddItem={openAddItem}
            itemsLoading={itemsLoading}
            itemsError={itemsError}
            onRetryItems={refreshItems}
            saveMessage={saveMessage}
            onSave={saveItem}
            onDelete={handleDeleteItem}
          />
        )}
      </main>

      {modalOpen && (
        <Modal
          title="Add New Item"
          onClose={() => setModalOpen(false)}
        >
          <ItemForm
            initialItem={null}
            categories={categories}
            onSave={saveItem}
            onCancel={() => setModalOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
}

export default App;
