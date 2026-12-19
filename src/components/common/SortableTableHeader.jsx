export default function SortableTableHeader({
  field,
  children,
  sortBy,
  sortDirection,
  onSort,
}) {
  const active = sortBy === field;

  return (
    <button
      type="button"
      className={`itinerary-sort-button ${active ? "active" : ""}`}
      onClick={() => onSort(field)}
      aria-label={`Sort by ${children}${active ? `, currently ${sortDirection === "asc" ? "ascending" : "descending"}` : ""}`}
    >
      <span>{children}</span>
      <span className="itinerary-sort-indicator" aria-hidden="true">
        {active ? (sortDirection === "asc" ? "▲" : "▼") : "↕"}
      </span>
    </button>
  );
}
