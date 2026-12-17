
import { Shirt, Footprints, Watch, Package } from "lucide-react";
import Header from "../components/layout/Header";
import "../styles/dashboard.css";

export default function Dashboard({
  onAddItem,
  categories,
  categoriesLoading,
  categoriesError,
  onRetry,
  onCategorySelect,
  items,
  itemsLoading,
  itemsError,
  onRetryItems,
  saveMessage,
}) {
  const stats = [
    { title: "Total Items", value: items.length, icon: Package },
    {
      title: "Active Items",
      value: items.filter((item) => item.status === "active").length,
      icon: Shirt,
    },
    { title: "Categories", value: categories.length, icon: Footprints },
    {
      title: "Subcategories",
      value: categories.reduce(
        (total, category) => total + category.subcategories.length,
        0
      ),
      icon: Watch,
    },
  ];

  return (
    <div className="dashboard-page">
      <Header onAddItem={onAddItem} />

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

      <section className="welcome-section">
        <div>
          <span className="eyebrow">YOUR PERSONAL STYLE SPACE</span>
          <h1>Welcome to ShivCloset.</h1>
          <p>Everything you own. One beautiful wardrobe.</p>
        </div>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-icon">
                <Icon size={21} />
              </div>
              <p>{stat.title}</p>
              <h2>{itemsLoading && stat.title.includes("Item") ? "…" : stat.value}</h2>
            </div>
          );
        })}
      </section>

      <section className="category-section">
        <div className="section-heading">
          <div>
            <h2>Explore Categories</h2>
            <p>Browse your collection by category</p>
          </div>
        </div>

        <div className="category-grid">
          {categories.map((category) => (
            <button
              className="category-card"
              key={category.id}
              onClick={() => onCategorySelect(category.id)}
            >
              <span>{category.name}</span>
              <span className="category-arrow">↗</span>
            </button>
          ))}
          {categoriesLoading && (
            <p className="category-data-message">Loading categories...</p>
          )}
          {categoriesError && (
            <div className="category-data-message">
              <p>Could not load categories.</p>
              <button className="category-retry" onClick={onRetry}>Retry</button>
            </div>
          )}
        </div>
      </section>

      <section className="empty-wardrobe">
        <div className="empty-icon">
          <Shirt size={30} />
        </div>
        <h2>Your wardrobe starts here</h2>
        <p>Add your first clothing item to build your digital wardrobe.</p>
        <button className="add-item-button" onClick={onAddItem}>
          + Add Your First Item
        </button>
      </section>
    </div>
  );
}
