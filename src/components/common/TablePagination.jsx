export default function TablePagination({
  idPrefix,
  page,
  limit,
  total,
  totalPages,
  itemLabel,
  onPageChange,
  onPageSizeChange,
}) {
  const firstPage = Math.min(Math.max(1, page - 2), Math.max(1, totalPages - 4));
  const visiblePages = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstPage + index,
  );

  return (
    <div className="itinerary-pagination">
      <div className="itinerary-pagination-summary">
        Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, total)} of {total} {itemLabel}
      </div>
      <div className="itinerary-pagination-controls">
        <label htmlFor={`${idPrefix}-page-size`}>Rows</label>
        <select
          id={`${idPrefix}-page-size`}
          className="form-select form-select-sm"
          value={limit}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          <option value={10}>10</option>
          <option value={25}>25</option>
          <option value={50}>50</option>
          <option value={100}>100</option>
        </select>
        <button
          type="button"
          className="itinerary-page-button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          ‹
        </button>
        {visiblePages.map((pageNumber) => (
          <button
            key={pageNumber}
            type="button"
            className={`itinerary-page-button${pageNumber === page ? " is-current" : ""}`}
            aria-label={`Page ${pageNumber}`}
            aria-current={pageNumber === page ? "page" : undefined}
            onClick={() => onPageChange(pageNumber)}
          >
            {pageNumber}
          </button>
        ))}
        <button
          type="button"
          className="itinerary-page-button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          ›
        </button>
      </div>
    </div>
  );
}
