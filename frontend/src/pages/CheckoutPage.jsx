import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, ShieldCheck, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import { checkoutOrder } from '../api/orders';
import { CartSkeleton } from '../components/Skeletons';
import Spinner from '../components/Spinner';
import { useCart } from '../context/CartContext';
import { parseApiError } from '../utils/errors';
import { formatINR } from '../utils/format';

export default function CheckoutPage() {
  const { cart, loading, refreshCart, resetCartLocal } = useCart();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState('');
  const [addressError, setAddressError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    refreshCart().catch(() => {});
  }, [refreshCart]);

  const items = cart?.items || [];

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setServerError('');

    const trimmed = shippingAddress.trim();
    if (!trimmed) {
      setAddressError('Please enter your shipping address.');
      return;
    }
    if (trimmed.length < 5) {
      setAddressError('Please enter a complete shipping address.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await checkoutOrder(trimmed);
      resetCartLocal();
      toast.success(`Order #${order.id} placed! Complete payment to confirm.`);
      navigate(`/orders/${order.id}/pay`, { replace: true });
    } catch (err) {
      const msg = parseApiError(err, 'Failed to place order.');
      setServerError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && items.length === 0) {
    return <CartSkeleton />;
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">Your cart is empty</h1>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Add products to your cart before proceeding to checkout.
        </p>
        <Link
          to="/"
          className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          Browse products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/cart"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to cart
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Checkout
          </h1>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Shipping form */}
        <form
          onSubmit={handlePlaceOrder}
          noValidate
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2"
        >
          <div className="mb-4 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-semibold text-slate-900">Shipping Address</h2>
          </div>

          {serverError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {serverError}
            </div>
          )}

          <div>
            <label
              htmlFor="shipping-address"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Full delivery address
            </label>
            <textarea
              id="shipping-address"
              rows={4}
              value={shippingAddress}
              onChange={(e) => {
                setShippingAddress(e.target.value);
                if (addressError) setAddressError('');
              }}
              placeholder="Flat / House No., Street, Landmark, City, State - PIN Code"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 transition focus:outline-none focus:ring-2 ${
                addressError
                  ? 'border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/20'
                  : 'border-slate-200 bg-slate-50 focus:border-brand-500 focus:bg-white focus:ring-brand-500/20'
              }`}
            />
            {addressError && (
              <p className="mt-1 text-xs font-medium text-rose-600">{addressError}</p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Next step: test payment gateway
            </span>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Spinner size="sm" />
                  <span>Placing order...</span>
                </>
              ) : (
                'Place order'
              )}
            </button>
          </div>
        </form>

        {/* Order summary */}
        <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Order Summary</h2>
          <ul className="mt-4 divide-y divide-slate-100 text-sm">
            {items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-slate-900">{item.product_name}</p>
                  <p className="text-xs text-slate-500">
                    Qty: {item.quantity} × {formatINR(item.price)}
                  </p>
                </div>
                <span className="font-semibold text-slate-900">
                  {formatINR(item.subtotal)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-base font-bold text-slate-900">
            <span>Total</span>
            <span>{formatINR(cart.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

