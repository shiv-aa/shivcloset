
import ItemCard from "./ItemCard";

export default function ItemGrid({ items, onEdit, onDelete, loading }) {
  if (loading && !items.length) {
    return (
      <div className="no-items">
        <p>Loading your wardrobe...</p>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="no-items">
        <h3>No items found</h3>
        <p>Try changing your search or category filter.</p>
      </div>
    );
  }

  return (
    <div className="item-grid">
      {items.map((item) => (
        <ItemCard
          key={item.id}
          item={item}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
