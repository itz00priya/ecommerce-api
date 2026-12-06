import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { CartSkeleton } from '../components/Skeletons';
import Spinner from '../components/Spinner';
import { useCart } from '../context/CartContext';
import { parseApiError } from '../utils/errors';
import { formatINR } from '../utils/format';

export default function CartPage() {
  const { cart, itemCount, loading, refreshCart, updateItem, removeItem, clearAll } = useCart();
  const [busyItemId, setBusyItemId] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [stockLimits, setStockLimits] = useState({});

  useEffect(() => {
    refreshCart().catch((err) => {
      toast.error(parseApiError(err, 'Failed to load your cart.'));
    });
  }, [refreshCart]);

  const handleQuantityChange = async (item, nextQty) => {
    if (nextQty < 1) return;
    setBusyItemId(item.id);
    try {
      await updateItem(item.id, nextQty);
    } catch (err) {
      const msg = parseApiError(err, 'Unable to update quantity.');
      const match = msg.match(/Only\s+(\d+)\s+in stock/i);
      if (match) {
        setStockLimits((prev) => ({ ...prev, [item.id]: Number(match[1]) }));
      }
      toast.error(msg);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemoveItem = async (item) => {
    setBusyItemId(item.id);
    try {
      await removeItem(item.id);
      toast.success(`Removed "${item.product_name}"`);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to remove item.'));
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClearCart = async () => {
    setClearing(true);
    try {
      await clearAll();
      toast.success('Cart cleared');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to clear cart.'));
    } finally {
      setClearing(false);
    }
  };

  const items = cart?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Shopping Cart
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review your items and adjust quantities before checkout.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            disabled={clearing}
            onClick={handleClearCart}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-medium text-rose-600 shadow-sm transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {clearing ? <Spinner size="sm" /> : <Trash2 className="h-4 w-4" />}
            <span>Clear cart</span>
          </button>
        )}
      </div>

      {loading && items.length === 0 ? (
        <CartSkeleton />
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <ShoppingCart className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">Your cart is empty</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Looks like you haven&apos;t added anything to your cart yet.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            Browse products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Items list */}
          <div className="space-y-4 lg:col-span-2">
            {items.map((item) => {
              const isBusy = busyItemId === item.id || clearing;
              const knownMax = stockLimits[item.id];
              const atMaxStock = typeof knownMax === 'number' && item.quantity >= knownMax;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.product_name}
                    </h3>
                    <p className="text-sm text-slate-500">
                      Unit price: <span className="font-medium text-slate-700">{formatINR(item.price)}</span>
                    </p>
                    {typeof knownMax === 'number' && (
                      <p className="text-xs font-medium text-amber-600">
                        Max available stock: {knownMax}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                    {/* Quantity stepper */}
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        disabled={item.quantity <= 1 || isBusy}
                        onClick={() => handleQuantityChange(item, item.quantity - 1)}
                        aria-label={`Decrease quantity of ${item.product_name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 transition hover:bg-white hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>

                      <span className="min-w-[2.5rem] text-center text-sm font-semibold text-slate-900">
                        {busyItemId === item.id ? <Spinner size="sm" className="text-brand-600" /> : item.quantity}
                      </span>

                      <button
                        type="button"
                        disabled={isBusy || atMaxStock}
                        onClick={() => handleQuantityChange(item, item.quantity + 1)}
                        aria-label={`Increase quantity of ${item.product_name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 transition hover:bg-white hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="min-w-[6.5rem] text-right">
                      <p className="text-xs text-slate-400">Subtotal</p>
                      <p className="text-base font-bold text-slate-900">
                        {formatINR(item.subtotal)}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRemoveItem(item)}
                      aria-label={`Remove ${item.product_name}`}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary card */}
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Order Summary</h2>

            <dl className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <dt>Total items</dt>
                <dd className="font-medium text-slate-900">{itemCount}</dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
                <dt>Total</dt>
                <dd>{formatINR(cart.total)}</dd>
              </div>
            </dl>

            <Link
              to="/checkout"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <span>Proceed to checkout</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              to="/"
              className="mt-3 block text-center text-sm font-medium text-slate-500 hover:text-slate-700"
            >
              Continue shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

