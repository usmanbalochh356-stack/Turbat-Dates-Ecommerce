import { Check, Search, ShoppingBag, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Category, Product, WeightOption } from '../types.ts';
import { formatPKR, getWeightUnitPrice } from '../utils/pricing.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ShopViewProps {
  categories: Category[];
  products: Product[];
  onViewProduct: (productId: string) => void;
  onAddToCart: (product: Product, weight: WeightOption, quantity: number) => void;
}

type SortOrder = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export function ShopView({
  categories,
  products,
  onViewProduct,
  onAddToCart,
}: ShopViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured');
  const [selectedWeights, setSelectedWeights] = useState<Record<string, WeightOption>>({});
  const [addedId, setAddedId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat = selectedCategoryId === 'all' || p.categoryId === selectedCategoryId;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.variety.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortOrder === 'price-asc') {
      sorted.sort((a, b) => a.pricePerKg - b.pricePerKg);
    } else if (sortOrder === 'price-desc') {
      sorted.sort((a, b) => b.pricePerKg - a.pricePerKg);
    } else if (sortOrder === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }
    return sorted;
  }, [products, selectedCategoryId, searchQuery, sortOrder]);

  const handleQuickAdd = (product: Product) => {
    const weight =
      selectedWeights[product.id] ||
      (product.weights.includes('1kg') ? '1kg' : product.weights[0]);
    onAddToCart(product, weight, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId((prev) => (prev === product.id ? null : prev)), 1300);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#665B52] mb-1.5">
          Turbat Harvest Catalog · Prices in PKR
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1512]">
          Shop Fresh Turbat Dates
        </h1>
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E5DFD5]">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#665B52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Begum Jangi, Muzawati, gift boxes..."
            aria-label="Search dates catalog"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D8CFC2] rounded-lg text-[#1C1512] placeholder:text-[#8E8276] focus:outline-none focus:border-[#1E5631]"
          />
        </div>

        <div className="flex items-center gap-3">
          <SlidersHorizontal className="w-4 h-4 text-[#665B52]" aria-hidden="true" />
          <label htmlFor="shop-sort" className="text-xs font-medium text-[#5C4D42] whitespace-nowrap">
            Sort by
          </label>
          <select
            id="shop-sort"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            className="px-3 py-2 text-sm bg-white border border-[#D8CFC2] rounded-lg text-[#1C1512] focus:outline-none focus:border-[#1E5631]"
          >
            <option value="featured">Featured Harvest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-5 no-scrollbar" role="tablist" aria-label="Product categories">
        <button
          type="button"
          onClick={() => setSelectedCategoryId('all')}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCategoryId === 'all'
              ? 'bg-[#1E5631] text-white'
              : 'bg-[#F3F0EB] text-[#4A3E35] hover:bg-[#E8E2D7]'
          }`}
        >
          All Varieties ({products.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategoryId(cat.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategoryId === cat.id
                ? 'bg-[#1E5631] text-white'
                : 'bg-[#F3F0EB] text-[#4A3E35] hover:bg-[#E8E2D7]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-[#E5DFD5] rounded-xl p-12 text-center space-y-3 mt-4">
          <h2 className="font-display text-xl font-semibold text-[#1C1512]">
            No date varieties match your filter
          </h2>
          <p className="text-sm text-[#5C4D42]">
            Try clearing your search term or selecting All Varieties.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategoryId('all');
            }}
            className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#1E5631] rounded-lg hover:bg-[#164225] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mt-2">
          {filteredProducts.map((product) => {
            const activeWeight =
              selectedWeights[product.id] ||
              (product.weights.includes('1kg') ? '1kg' : product.weights[0]);
            const unitPrice = getWeightUnitPrice(product.pricePerKg, activeWeight);
            const inStock = product.stockKg > 0;
            const isAdded = addedId === product.id;

            return (
              <article
                key={product.id}
                className="group bg-white border border-[#E5DFD5] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => onViewProduct(product.id)}
                  className="aspect-[4/3] w-full bg-[#F3F0EB] overflow-hidden cursor-pointer block text-left"
                >
                  <ResilientImage
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#665B52]">
                      <span className="truncate">{product.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span className={inStock ? 'text-[#1E5631] font-medium shrink-0' : 'text-[#9F2D20] font-medium shrink-0'}>
                        {inStock ? `${product.stockKg} kg available` : 'Out of Stock'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewProduct(product.id)}
                      className="mt-1.5 text-left block w-full cursor-pointer"
                    >
                      <h2 className="font-display text-xl font-semibold text-[#1C1512] group-hover:text-[#1E5631] transition-colors">
                        {product.name}
                      </h2>
                    </button>

                    <p className="mt-1 text-xs text-[#665B52]">
                      {product.variety} · {product.origin}
                    </p>
                    <p className="mt-2 text-sm text-[#5C4D42] line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#EFEAE1] space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-base font-semibold text-[#1C1512] tabular-nums">
                        {formatPKR(unitPrice)}
                      </span>
                      <div className="flex items-center gap-1 bg-[#F3F0EB] p-0.5 rounded-md">
                        {product.weights.map((w) => (
                          <button
                            key={w}
                            type="button"
                            onClick={() =>
                              setSelectedWeights((prev) => ({ ...prev, [product.id]: w }))
                            }
                            className={`px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                              activeWeight === w
                                ? 'bg-white text-[#1C1512] shadow-xs'
                                : 'text-[#665B52] hover:text-[#1C1512]'
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onViewProduct(product.id)}
                        className="px-3 py-2.5 text-xs font-semibold text-[#1C1512] bg-[#FAF9F6] border border-[#DED6C9] hover:bg-[#F3F0EB] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        disabled={!inStock}
                        onClick={() => handleQuickAdd(product)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] disabled:bg-[#B8B0A4] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Add to Cart</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
