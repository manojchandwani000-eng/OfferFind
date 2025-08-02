import { type Category } from "@shared/schema";

interface CategoryFilterProps {
  categories: Category[];
  selectedCategory: string;
  onCategorySelect: (categoryId: string) => void;
}

export default function CategoryFilter({ categories, selectedCategory, onCategorySelect }: CategoryFilterProps) {
  return (
    <div className="p-4">
      <h2 className="font-semibold text-gray-800 mb-3">Browse by Category</h2>
      <div className="flex space-x-3 overflow-x-auto pb-2">
        {categories.map((category) => (
          <div 
            key={category.id}
            className="flex-shrink-0 text-center cursor-pointer"
            onClick={() => onCategorySelect(selectedCategory === category.id ? "" : category.id)}
          >
            <div className={`w-16 h-16 bg-gradient-to-br ${category.color} rounded-2xl flex items-center justify-center shadow-lg mb-2 ${
              selectedCategory === category.id ? 'ring-2 ring-[hsl(var(--trust-blue))]' : ''
            }`}>
              <i className={`${category.icon} text-white text-xl`}></i>
            </div>
            <span className="text-xs font-medium text-gray-600">{category.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
