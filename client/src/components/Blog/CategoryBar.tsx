import { LayoutGrid, X } from "lucide-react";
import { CATEGORIES } from "./constants";

interface CategoryBarProps {
  selectedCategories: string[];
  onToggle: (categoryName: string) => void;
  onClear: () => void;
  /** True when a search term is active, so "Clear all" stays useful. */
  hasSearch?: boolean;
}

/**
 * Horizontal, multi-select category filter that sits directly under the hero
 * banner. Selecting several categories widens the result set (OR), and the
 * trailing "Clear all" resets every active filter.
 */
const CategoryBar = ({ selectedCategories, onToggle, onClear, hasSearch = false }: CategoryBarProps) => {
  const noneSelected = selectedCategories.length === 0;
  const canClear = !noneSelected || hasSearch;

  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-2">
      <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* "All" is simply the empty selection */}
        <button
          type="button"
          onClick={onClear}
          aria-pressed={noneSelected}
          className={`inline-flex items-center gap-2 h-11 px-4 rounded-xl text-sm font-bold whitespace-nowrap border transition-colors flex-shrink-0 ${
            noneSelected
              ? "bg-[#042F2E] text-white border-[#042F2E]"
              : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-700"
          }`}
        >
          <LayoutGrid size={16} className="flex-shrink-0" />
          All
        </button>

        {CATEGORIES.map((category) => {
          const active = selectedCategories.includes(category.name);
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onToggle(category.name)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 h-11 px-4 rounded-xl text-sm font-bold whitespace-nowrap border transition-colors flex-shrink-0 ${
                active
                  ? "bg-orange-50 text-orange-700 border-orange-300"
                  : "bg-white text-gray-600 border-gray-200 hover:border-orange-300 hover:text-orange-700"
              }`}
            >
              <span
                aria-hidden="true"
                className="flex-shrink-0 flex items-center justify-center"
                style={{ color: active ? undefined : category.color }}
              >
                {category.icon}
              </span>
              {category.name}
            </button>
          );
        })}

        {/* Trailing clear control, pushed to the far end of the bar */}
        <div className="ml-auto pl-2 flex-shrink-0 sticky right-0 bg-white">
          <button
            type="button"
            onClick={onClear}
            disabled={!canClear}
            className="inline-flex items-center gap-1.5 h-11 px-4 rounded-xl text-sm font-bold whitespace-nowrap border transition-colors bg-gray-50 text-gray-600 border-gray-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-gray-50 disabled:hover:text-gray-600 disabled:hover:border-gray-200"
          >
            <X size={15} className="flex-shrink-0" />
            Clear all
            {selectedCategories.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[11px] font-extrabold">
                {selectedCategories.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategoryBar;
