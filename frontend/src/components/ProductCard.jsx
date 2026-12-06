import { useState } from 'react';
import { Package, ShoppingCart } from 'lucide-react';
import { formatINR } from '../utils/format';
import Spinner from './Spinner';

export default function ProductCard({ product, onAddToCart, isAdding }) {
  const [imgError, setImgError] = useState(false);
  const outOfStock = Number(product.stock) <= 0;
  const lowStock = !outOfStock && Number(product.stock) <= 5;

  const showImage = Boolean(product.image) && !imgError;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        {showImage ? (
          <img
            src={product.image}
            alt={product.name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
            <Package className="h-10 w-10 stroke-[1.5]" />
            <span className="text-xs font-medium">No image</span>
          </div>
        )}

        <div className="absolute right-3 top-3">
          {outOfStock ? (
            <span className="inline-flex items-center rounded-full bg-rose-600/95 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Out of stock
            </span>
          ) : lowStock ? (
            <span className="inline-flex items-center rounded-full bg-amber-500/95 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              Only {product.stock} left
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-emerald-600/95 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
              In stock ({product.stock})
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="mb-1 text-xs font-semibold uppercase tracking-wider text-brand-600">
          {product.category_name || 'General'}
        </span>

        <h3 className="line-clamp-1 text-base font-semibold text-slate-900" title={product.name}>
          {product.name}
        </h3>

        {product.description ? (
          <p className="mt-1 line-clamp-2 text-sm text-slate-500">
            {product.description}
          </p>
        ) : (
          <p className="mt-1 text-sm italic text-slate-400">No description available.</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-lg font-bold text-slate-900">
            {formatINR(product.price)}
          </span>

          <button
            type="button"
            disabled={outOfStock || isAdding}
            onClick={() => onAddToCart(product)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {isAdding ? (
              <>
                <Spinner size="sm" />
                <span>Adding...</span>
              </>
            ) : (
              <>
                <ShoppingCart className="h-4 w-4" />
                <span>{outOfStock ? 'Unavailable' : 'Add to cart'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

