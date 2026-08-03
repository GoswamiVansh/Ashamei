import { CATEGORIES } from "./constants";

interface BlogFilterProps {
  selectedCategories: string[];
  onCategoryToggle: (categoryId: string) => void;
  onClear: () => void;
}

const BlogFilter = ({
  selectedCategories,
  onCategoryToggle,
  onClear,
}: BlogFilterProps) => {
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
      <h3 className="text-lg font-black text-[#042F2E] p-4 bg-gray-50 border-b border-gray-100">Browse Categories</h3>
      <div className="p-2 space-y-1">
        {CATEGORIES.map((category) => (
          <label
            key={category.id}
            className="flex items-center justify-between p-3 rounded-lg hover:bg-orange-50 cursor-pointer transition-colors"
          >
            <div className="flex items-center">
              <div
                className="p-2 rounded-lg mr-3 shadow-sm"
                style={{
                  backgroundColor: `${category.color}15`,
                  color: category.color,
                  border: `1px solid ${category.color}30`
                }}
              >
                {category.icon}
              </div>
              <div className="flex-1">
                <div className="font-bold text-[#042F2E] text-sm">{category.name}</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={selectedCategories.includes(category.name)}
              onChange={() => onCategoryToggle(category.name)}
              className="w-4 h-4 text-orange-500 rounded focus:ring-orange-500 border-gray-300"
            />
          </label>
        ))}
      </div>

      <div className="p-4 border-t border-gray-100">
        <button
          className="w-full px-4 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 font-bold text-sm transition-colors"
          onClick={onClear}
        >
          Clear All Filters
        </button>
      </div>
    </div>
  );
};

export default BlogFilter;
