
import { Pencil, Trash2 } from "lucide-react";
import ItemImageCarousel from "./ItemImageCarousel";

export default function ItemCard({ item, onEdit, onDelete }) {
  const photoKey = (item.photos ?? [])
    .map((photo) => `${photo.photo_type}:${photo.image_path}`)
    .join("|");

  return (
    <article className="item-card">
      <div className="item-image">
        <ItemImageCarousel
          key={`${item.id}-${photoKey}-${item.image}-${item.wearingImage}`}
          item={item}
        />

        {item.status === "retired" && (
          <span className="item-status">Retired</span>
        )}

        <div className="item-actions">
          <button onClick={() => onEdit(item)} aria-label="Edit item">
            <Pencil size={16} />
          </button>
          <button onClick={() => onDelete(item.id)} aria-label="Delete item">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="item-details">
        <div className="item-category-row">
          <span className="item-category">{item.category || "Uncategorized"}</span>
          {item.subcategory && (
            <span className="item-subcategory">{item.subcategory}</span>
          )}
        </div>
        <h3>{item.name}</h3>
        {item.description && (
          <p className="item-description">{item.description}</p>
        )}
        <span className={`item-status-badge item-status-${item.status || "active"}`}>
          {(item.status || "active").charAt(0).toUpperCase() +
            (item.status || "active").slice(1)}
        </span>
      </div>
    </article>
  );
}
