export default function Pagination({ page, totalPages, total, limit, onPage }) {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-4 text-sm text-gray-500">
      <span>
        Page <strong className="text-gray-800">{page}</strong> of {totalPages}
        {total != null && <span> · {total} total</span>}
      </span>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => onPage?.(page - 1)}
          className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:border-red-400 hover:text-red-600 transition-colors">
          Prev
        </button>
        <button disabled={page >= totalPages} onClick={() => onPage?.(page + 1)}
          className="px-3 py-1.5 rounded-lg border border-gray-200 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:border-red-400 hover:text-red-600 transition-colors">
          Next
        </button>
      </div>
    </div>
  );
}