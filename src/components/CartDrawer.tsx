import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem, Product, WeightOption } from '../types.ts';
import { WEIGHT_KG_MAP, formatPKR, getWeightUnitPrice } from '../utils/pricing.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  onUpdateQty: (productId: string, weight: WeightOption, quantity: number) => void;
  onRemoveItem: (productId: string, weight: WeightOption) => void;
  onProceedToCart: () => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  products,
  onUpdateQty,
  onRemoveItem,
  onProceedToCart,
  onProceedToCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const resolved = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const unitPrice = getWeightUnitPrice(product.pricePerKg, item.weight);
      return { item, product, unitPrice, lineTotal: unitPrice * item.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolved.reduce((sum, r) => sum + r.lineTotal, 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-[#1C1512]/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md bg-[#FAF9F6] h-full flex flex-col border-l border-[#E5DFD5] shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5DFD5] bg-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#1E5631]" />
            <h2 className="font-display text-lg font-semibold text-[#1C1512]">
              Your Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-2 rounded-lg text-[#5C4D42] hover:bg-[#F3F0EB] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {resolved.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <ShoppingBag className="w-10 h-10 text-[#9C9083] mx-auto" strokeWidth={1.5} />
              <p className="font-display text-lg font-semibold text-[#1C1512]">
                Your bag is empty
              </p>
              <p className="text-xs text-[#665B52]">
                Explore Begum Jangi, Muzawati, Aseel, and gift boxes from Turbat.
              </p>
            </div>
          ) : (
            resolved.map(({ item, product, unitPrice, lineTotal }) => {
              const maxQty = Math.max(
                1,
                Math.floor(product.stockKg / (WEIGHT_KG_MAP[item.weight] ?? 1))
              );
              return (
                <div
                  key={`${item.productId}-${item.weight}`}
                  className="bg-white border border-[#E5DFD5] rounded-xl p-4 flex gap-4"
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F3F0EB] shrink-0">
                    <ResilientImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#1C1512] truncate">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[#665B52]">
                          Pack: {item.weight} · {formatPKR(unitPrice)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId, item.weight)}
                        aria-label={`Remove ${product.name}`}
                        className="text-[#8E8276] hover:text-[#9F2D20] p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-[#DED6C9] rounded-md bg-[#FAF9F6]">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(item.productId, item.weight, Math.max(1, item.quantity - 1))
                          }
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#5C4D42] hover:text-[#1C1512] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(
                              item.productId,
                              item.weight,
                              Math.min(maxQty, item.quantity + 1)
                            )
                          }
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#5C4D42] hover:text-[#1C1512] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#1C1512] tabular-nums">
                        {formatPKR(lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {resolved.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E5DFD5] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5C4D42]">Subtotal</span>
              <span className="font-mono text-base font-semibold text-[#1C1512] tabular-nums">
                {formatPKR(subtotal)}
              </span>
            </div>
            <p className="text-xs text-[#665B52]">
              Delivery fee calculated at checkout based on destination city and parcel weight.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedToCart();
                }}
                className="py-3 px-4 text-xs font-semibold text-[#1C1512] bg-[#FAF9F6] border border-[#D8CFC2] hover:bg-[#F3F0EB] rounded-lg cursor-pointer"
              >
                Review Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedToCheckout();
                }}
                className="py-3 px-4 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
