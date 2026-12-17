
export default function CategoryFilter({
  selected,
  onSelect,
  categories,
  categoriesLoading,
  categoriesError,
  onRetry,
}) {
  return (
    <div className="category-filter">
      <button
        className={selected === "all" ? "active" : ""}
        onClick={() => onSelect("all")}
      >
        All Items
      </button>

      {categories.map((category) => (
        <button
          key={category.id}
          className={selected === category.id ? "active" : ""}
          onClick={() => onSelect(category.id)}
        >
          {category.name}
        </button>
      ))}
      {categoriesLoading && (
        <span className="category-data-message">Loading categories...</span>
      )}
      {categoriesError && (
        <span className="category-data-message">
          Could not load categories.{" "}
          <button className="category-retry" onClick={onRetry}>Retry</button>
        </span>
      )}
    </div>
  );
}
