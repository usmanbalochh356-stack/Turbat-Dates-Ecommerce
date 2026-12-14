import { ArrowRight, Check, ShoppingBag, Star, Truck, ShieldCheck, Sprout } from 'lucide-react';
import { useState } from 'react';
import type { Product, Review, SiteContent, WeightOption } from '../types.ts';
import { formatPKR, getWeightUnitPrice } from '../utils/pricing.ts';
import type { PageRoute } from './Header.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface HomeViewProps {
  siteContent: SiteContent;
  featuredProducts: Product[];
  reviews: Review[];
  onNavigate: (route: PageRoute) => void;
  onViewProduct: (productId: string) => void;
  onAddToCart: (product: Product, weight: WeightOption, quantity: number) => void;
}

export function HomeView({
  siteContent,
  featuredProducts,
  reviews,
  onNavigate,
  onViewProduct,
  onAddToCart,
}: HomeViewProps) {
  const [selectedWeights, setSelectedWeights] = useState<Record<string, WeightOption>>({});
  const [addedId, setAddedId] = useState<string | null>(null);

  const handleQuickAdd = (product: Product) => {
    const weight = selectedWeights[product.id] || (product.weights.includes('1kg') ? '1kg' : product.weights[0]);
    onAddToCart(product, weight, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId((prev) => (prev === product.id ? null : prev)), 1400);
  };

  return (
    <div>
      {/* 1. Hero Showcase */}
      <section className="border-b border-[#E5DFD5] bg-[#F3F0EB]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 px-4 sm:px-6 lg:px-8 py-14 lg:py-20 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#5C4D42] mb-4">
              Turbat, District Kech · Balochistan · Harvest 2026
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-[#1C1512] [text-wrap:balance]">
              {siteContent.heroHeadline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#5C4D42] leading-relaxed max-w-xl">
              {siteContent.heroSubtext}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#1C1512] bg-white border border-[#D8CFC2] hover:bg-[#FAF9F6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Track Your Order
              </button>
            </div>

            <div className="mt-10 pt-8 border-t border-[#DFD8CC] grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <p className="font-display text-2xl font-semibold text-[#1C1512] tabular-nums">9+</p>
                <p className="text-xs text-[#665B52] mt-0.5">Turbat Cultivars</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-[#1C1512] tabular-nums">100%</p>
                <p className="text-xs text-[#665B52] mt-0.5">Syrup-Free Harvest</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-[#1C1512] tabular-nums">2–4 Days</p>
                <p className="text-xs text-[#665B52] mt-0.5">Pakistan Delivery</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[540px]">
            <ResilientImage
              src="/src/assets/images/hero_turbat_dates_1797262664904.jpg"
              alt="Fresh Begum Jangi and Muzawati dates harvested in Turbat, Balochistan with palm groves behind"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 2. Featured Harvest Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#665B52] mb-1.5">
              Direct From District Kech · Freshly Graded
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1512] [text-wrap:balance]">
              Popular Date Varieties
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E5631] hover:text-[#164225] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {featuredProducts.slice(0, 6).map((product) => {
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
                    alt={`${product.name} — ${product.variety}`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#665B52]">
                      <span className="truncate">{product.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span className={inStock ? 'text-[#1E5631] font-medium shrink-0' : 'text-[#9F2D20] font-medium shrink-0'}>
                        {inStock ? 'In Stock' : 'Sold Out'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewProduct(product.id)}
                      className="mt-1.5 text-left block w-full cursor-pointer"
                    >
                      <h3 className="font-display text-xl font-semibold text-[#1C1512] group-hover:text-[#1E5631] transition-colors">
                        {product.name}
                      </h3>
                    </button>

                    <p className="mt-1.5 text-sm text-[#5C4D42] line-clamp-2 leading-relaxed">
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
      </section>

      {/* 3. About Our Business & Why Choose Our Dates */}
      <section className="bg-[#F3F0EB] border-y border-[#E5DFD5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5DFD5]">
              <ResilientImage
                src="/src/assets/images/story_kech_oasis_1797262666849.jpg"
                alt="Date palm orchard harvest baskets in Kech Valley, Turbat"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#665B52] mb-1.5">
                Why Choose Turbat Harvest
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1512] [text-wrap:balance]">
                {siteContent.aboutTitle}
              </h2>
            </div>

            <p className="text-base text-[#4A3E35] leading-relaxed">
              {siteContent.aboutStory}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
              <div className="space-y-2">
                <Sprout className="w-5 h-5 text-[#1E5631]" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-[#1C1512]">Single-Region Sourcing</h3>
                <p className="text-xs text-[#5C4D42] leading-relaxed">
                  Direct orchard lots from Absor, Tump, and Dasht growers without wholesale middlemen.
                </p>
              </div>
              <div className="space-y-2">
                <ShieldCheck className="w-5 h-5 text-[#1E5631]" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-[#1C1512]">Hygienic Grading</h3>
                <p className="text-xs text-[#5C4D42] leading-relaxed">
                  Hand-sorted by moisture and intact skin with zero glucose coating or preservatives.
                </p>
              </div>
              <div className="space-y-2">
                <Truck className="w-5 h-5 text-[#1E5631]" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-[#1C1512]">Nationwide Dispatch</h3>
                <p className="text-xs text-[#5C4D42] leading-relaxed">
                  Same-day drop in Turbat and insured courier delivery to Karachi, Lahore, Islamabad, and Quetta.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E5631] hover:text-[#164225] cursor-pointer"
              >
                <span>Read Our Full Story</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Verified Customer Testimonials (Claim-to-Proof Adjacency) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="mb-10">
          <p className="text-xs font-medium text-[#665B52] mb-1.5">
            Verified Buyers Across Pakistan
          </p>
          <h2 className="font-display text-3xl font-semibold text-[#1C1512]">
            What Households & Corporate Buyers Say
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.slice(0, 3).map((review) => (
            <blockquote
              key={review.id}
              className="bg-white border border-[#E5DFD5] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-[#B5822C]" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-[#3B3029] leading-relaxed">
                  “{review.comment}”
                </p>
              </div>
              <footer className="text-xs text-[#665B52] pt-3 border-t border-[#EFEAE1]">
                <span className="font-semibold text-[#1C1512]">{review.authorName}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{review.authorCity}</span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-[#1E5631]">Verified Buyer</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </div>
  );
}
