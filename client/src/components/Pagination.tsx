import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  limit: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const Pagination = ({
  currentPage,
  totalItems,
  limit,
  onPageChange,
  className = "",
}: PaginationProps) => {
  const totalPages = Math.ceil(totalItems / limit);

  const handlePageChangeWrapper = (newPage: number) => {
    onPageChange(newPage);
    window.scrollTo(0, 0);
  };

  if (totalPages <= 1) return null;

  return (
    <div
      className={`flex justify-center items-center mt-10 gap-2 sm:gap-3 ${className}`}
    >
      <button
        onClick={() => handlePageChangeWrapper(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="inline-flex items-center gap-1.5 h-11 px-4 sm:px-5 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 shadow-sm transition-colors hover:border-orange-300 hover:text-orange-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-gray-700"
      >
        <ChevronLeft className="w-4 h-4 flex-shrink-0" />
        Previous
      </button>
      <span className="inline-flex items-center h-11 px-3 sm:px-4 text-sm font-bold text-gray-500 whitespace-nowrap">
        Page {currentPage} of {totalPages}
      </span>
      <button
        onClick={() =>
          handlePageChangeWrapper(Math.min(totalPages, currentPage + 1))
        }
        disabled={currentPage >= totalPages}
        className="inline-flex items-center gap-1.5 h-11 px-4 sm:px-5 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 shadow-sm transition-colors hover:border-orange-300 hover:text-orange-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-gray-700"
      >
        Next
        <ChevronRight className="w-4 h-4 flex-shrink-0" />
      </button>
    </div>
  );
};

export default Pagination;
