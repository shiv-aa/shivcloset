
import { Search, Bell, Plus } from "lucide-react";

export default function Header({ onAddItem }) {
  return (
    <header className="app-header">
      <div>
        <h2>My Wardrobe</h2>
        <p>Manage your personal style collection</p>
      </div>

      <div className="header-actions">
        <div className="search-box">
          <Search size={18} />
          <input placeholder="Search your wardrobe..." />
        </div>

        <button className="icon-button" aria-label="Notifications">
          <Bell size={19} />
        </button>

        <button className="add-item-button" onClick={onAddItem}>
          <Plus size={18} />
          Add Item
        </button>
      </div>
    </header>
  );
}
