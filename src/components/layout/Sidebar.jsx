
import {
  LayoutDashboard,
  Shirt,
  Settings,
} from "lucide-react";

function Sidebar({
  activeCategory,
  onCategoryChange,
  categories,
  categoriesLoading,
  categoriesError,
  onRetry,
}) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">S</div>
        <div>
          <h2>ShivCloset</h2>
          <span>PERSONAL WARDROBE</span>
        </div>
      </div>

      <p className="menu-label">MENU</p>

      <nav className="category-list">
        <button
          className={`nav-item ${activeCategory === "overview" ? "active" : ""}`}
          onClick={() => onCategoryChange("overview")}
        >
          <LayoutDashboard size={18} />
          <span>Overview</span>
        </button>

        {categories.map((category) => (
          <button
            key={category.id}
            className={`nav-item ${activeCategory === category.id ? "active" : ""}`}
            onClick={() => onCategoryChange(category.id)}
          >
            <Shirt size={18} />
            <span>{category.name}</span>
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
      </nav>

      <div className="sidebar-bottom">
        <button
          className={`nav-item ${activeCategory === "settings" ? "active" : ""}`}
          onClick={() => onCategoryChange("settings")}
        >
          <Settings size={18} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
