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
      className={`flex justify-center items-center mt-8 gap-2 ${className}`}
    >
      <button
        onClick={() => handlePageChangeWrapper(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="flex items-center px-4 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium hover:bg-gray-50 bg-white transition-colors text-gray-700"
      >
        <ChevronLeft className="w-4 h-4 mr-1" />
        Previous
      </button>
      <span className="px-4 py-2 text-sm font-medium text-gray-700">
        Page {currentPage} of {totalPages}
      </span>
      <button
        onClick={() =>
          handlePageChangeWrapper(Math.min(totalPages, currentPage + 1))
        }
        disabled={currentPage >= totalPages}
        className="flex items-center px-4 py-2 border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium hover:bg-gray-50 bg-white transition-colors text-gray-700"
      >
        Next
        <ChevronRight className="w-4 h-4 ml-1" />
      </button>
    </div>
  );
};

export default Pagination;
