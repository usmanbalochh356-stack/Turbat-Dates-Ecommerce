import { ArrowLeft, Check, Minus, Package, Plus, ShieldCheck, ShoppingBag, Star } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Product, PublicUser, Review, WeightOption } from '../types.ts';
import { WEIGHT_KG_MAP, formatPKR, getWeightUnitPrice } from '../utils/pricing.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ProductDetailViewProps {
  product: Product;
  reviews: Review[];
  user: PublicUser | null;
  onBackToShop: () => void;
  onAddToCart: (product: Product, weight: WeightOption, quantity: number) => void;
  onReviewAdded: (review: Review) => void;
  onGoToAccount: () => void;
}

export function ProductDetailView({
  product,
  reviews,
  user,
  onBackToShop,
  onAddToCart,
  onReviewAdded,
  onGoToAccount,
}: ProductDetailViewProps) {
  const [selectedWeight, setSelectedWeight] = useState<WeightOption>(
    product.weights.includes('1kg') ? '1kg' : product.weights[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const unitPrice = getWeightUnitPrice(product.pricePerKg, selectedWeight);
  const selectedWeightKg = WEIGHT_KG_MAP[selectedWeight];
  const maxQtyForWeight = Math.max(0, Math.floor(product.stockKg / selectedWeightKg));
  const canBuy = maxQtyForWeight >= 1;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handleAdd = () => {
    if (!canBuy) return;
    const clampedQty = Math.min(quantity, maxQtyForWeight);
    onAddToCart(product, selectedWeight, clampedQty);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1600);
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || 'Could not submit review.');
      } else {
        onReviewAdded(data.review);
        setComment('');
        setReviewSuccess('Thank you! Your verified review has been published.');
      }
    } catch {
      setReviewError('Network error while submitting review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={onBackToShop}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5C4D42] hover:text-[#1C1512] mb-8 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Catalog</span>
      </button>

      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Sticky Image Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F3F0EB] border border-[#E5DFD5]">
            <ResilientImage
              src={product.imageUrl}
              alt={`${product.name} from ${product.origin}`}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#665B52]">
            <span>Origin: {product.origin}</span>
            <span aria-hidden="true">·</span>
            <span>Variety: {product.variety}</span>
            <span aria-hidden="true">·</span>
            <span>Base Rate: {formatPKR(product.pricePerKg)} / kg</span>
          </div>
        </div>

        {/* Sticky Purchase Panel */}
        <div className="lg:col-span-6 space-y-6 bg-white border border-[#E5DFD5] rounded-xl p-6 sm:p-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#665B52] mb-2">
              <span>{product.categoryName}</span>
              {product.badgeText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#1E5631]">{product.badgeText}</span>
                </>
              )}
              {avgRating && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#1C1512] font-medium tabular-nums">
                    <Star className="w-3.5 h-3.5 text-[#B5822C] fill-current" />
                    {avgRating} ({reviews.length})
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1512]">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-mono text-2xl font-semibold text-[#1C1512] tabular-nums">
                {formatPKR(unitPrice)}
              </span>
              <span className="text-xs text-[#665B52]">
                per {selectedWeight} pack
              </span>
            </div>

            <p className={`mt-2 text-xs font-medium ${canBuy ? 'text-[#1E5631]' : 'text-[#9F2D20]'}`}>
              {canBuy
                ? `In Stock — ${product.stockKg} kg fresh harvest available`
                : 'Currently out of stock for this pack weight'}
            </p>
          </div>

          <p className="text-sm sm:text-base text-[#4A3E35] leading-relaxed">
            {product.description}
          </p>

          {/* Weight Selector */}
          <div className="space-y-2.5 pt-2 border-t border-[#EFEAE1]">
            <label className="block text-xs font-semibold text-[#1C1512]">
              Select Pack Weight
            </label>
            <div className="grid grid-cols-4 gap-2.5">
              {product.weights.map((w) => {
                const wPrice = getWeightUnitPrice(product.pricePerKg, w);
                const selected = selectedWeight === w;
                return (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      setSelectedWeight(w);
                      setQuantity(1);
                    }}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#1E5631] bg-[#1E5631]/5 text-[#1C1512]'
                        : 'border-[#DED6C9] bg-[#FAF9F6] text-[#5C4D42] hover:border-[#B8AD9E]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{w}</div>
                    <div className="font-mono text-xs tabular-nums text-[#665B52] mt-0.5">
                      {formatPKR(wPrice)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add to Cart */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <div className="inline-flex items-center justify-between border border-[#D8CFC2] rounded-lg bg-[#FAF9F6] px-2 h-12 sm:w-36">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2 text-[#4A3E35] hover:text-[#1C1512] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, maxQtyForWeight), q + 1))}
                className="p-2 text-[#4A3E35] hover:text-[#1C1512] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!canBuy}
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 h-12 px-6 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] disabled:bg-[#B8B0A4] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart · {formatPKR(unitPrice * quantity)}</span>
                </>
              )}
            </button>
          </div>

          {/* Storage & Packaging Instructions */}
          <div className="pt-5 border-t border-[#EFEAE1] space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#1E5631] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-semibold text-[#1C1512]">Storage Instructions</h2>
                <p className="text-xs text-[#5C4D42] leading-relaxed mt-0.5">
                  {product.storageInstructions}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Package className="w-5 h-5 text-[#1E5631] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xs font-semibold text-[#1C1512]">Packaging Details</h2>
                <p className="text-xs text-[#5C4D42] leading-relaxed mt-0.5">
                  {product.packagingDetails}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews Section */}
      <section className="mt-16 pt-12 border-t border-[#E5DFD5] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1C1512]">
              Customer Reviews ({reviews.length})
            </h2>
            <p className="text-xs text-[#665B52] mt-1">
              Ratings from verified Turbat Harvest buyers.
            </p>
          </div>

          {reviews.length === 0 ? (
            <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 text-sm text-[#5C4D42]">
              No reviews yet for this variety. Be the first verified customer to share your feedback.
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-[#E5DFD5] rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-1 text-[#B5822C]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <span className="text-xs text-[#665B52] tabular-nums">
                      {new Date(rev.createdAt).toLocaleDateString('en-PK', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-sm text-[#3B3029] leading-relaxed">{rev.comment}</p>
                  <p className="text-xs text-[#665B52]">
                    <span className="font-semibold text-[#1C1512]">{rev.authorName}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{rev.authorCity}</span>
                    {rev.verifiedPurchase && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-[#1E5631]">Verified Purchase</span>
                      </>
                    )}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Review Submission Form */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#1C1512]">
              Write a Product Review
            </h3>

            {!user ? (
              <div className="space-y-3 text-sm text-[#5C4D42]">
                <p>Sign in with an account that has ordered this date variety to publish a verified review.</p>
                <button
                  type="button"
                  onClick={onGoToAccount}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
                >
                  Sign In to Review
                </button>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setRating(starVal)}
                        aria-label={`Rate ${starVal} stars`}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            starVal <= rating
                              ? 'text-[#B5822C] fill-current'
                              : 'text-[#D8CFC2]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="review-comment" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                    Your Experience
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share taste, moisture, and delivery packaging feedback..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg text-[#1C1512] focus:outline-none focus:border-[#1E5631]"
                  />
                </div>

                {reviewError && (
                  <p className="text-xs text-[#9F2D20] bg-[#9F2D20]/10 px-3 py-2 rounded-lg">
                    {reviewError}
                  </p>
                )}
                {reviewSuccess && (
                  <p className="text-xs text-[#1E5631] bg-[#1E5631]/10 px-3 py-2 rounded-lg">
                    {reviewSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-2.5 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] disabled:bg-[#9BA89E] rounded-lg transition-colors cursor-pointer"
                >
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
