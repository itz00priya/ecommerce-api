import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchOrderById } from '../api/orders';
import { createPayment, simulatePayment, verifyPayment } from '../api/payments';
import { OrderDetailSkeleton } from '../components/Skeletons';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { parseApiError } from '../utils/errors';
import { formatDate, formatINR } from '../utils/format';

export default function PaymentPage() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [paying, setPaying] = useState(false);
  const [stepLabel, setStepLabel] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [paidResult, setPaidResult] = useState(null);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const data = await fetchOrderById(id);
      setOrder(data);
    } catch (err) {
      const msg = parseApiError(err, 'Failed to load order details.');
      setFetchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handlePay = async () => {
    if (!order) return;
    setPaying(true);
    setPaymentError('');

    try {
      setStepLabel('1/3 Creating payment session...');
      const created = await createPayment(order.id);

      setStepLabel('2/3 Simulating gateway authorization...');
      const simulated = await simulatePayment(created.gateway_order_id);

      setStepLabel('3/3 Verifying payment signature...');
      const verified = await verifyPayment({
        gateway_order_id: simulated.gateway_order_id,
        gateway_payment_id: simulated.gateway_payment_id,
        signature: simulated.signature,
      });

      setPaidResult(verified);
      setOrder((prev) => (prev ? { ...prev, status: 'paid' } : prev));
      toast.success('Payment verified! Your order is now paid.');
    } catch (err) {
      const msg = parseApiError(err, 'Payment failed. Please try again.');
      setPaymentError(msg);
      toast.error(msg);
    } finally {
      setPaying(false);
      setStepLabel('');
    }
  };

  if (loading) {
    return <OrderDetailSkeleton />;
  }

  if (fetchError) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-sm font-medium text-rose-700">{fetchError}</p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={loadOrder}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            Retry
          </button>
          <Link
            to="/orders"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Back to orders
          </Link>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const isPending = order.status?.toLowerCase() === 'pending';
  const isPaid = order.status?.toLowerCase() === 'paid' || Boolean(paidResult);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/orders"
          className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to orders
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Pay for Order #{order.id}
          </h1>
          <StatusBadge status={order.status} />
        </div>
      </div>

      {/* Order summary card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <h2 className="text-base font-semibold text-slate-900">Order Summary</h2>
          <span className="text-xs text-slate-500">{formatDate(order.created_at)}</span>
        </div>

        <ul className="mt-3 divide-y divide-slate-100 text-sm">
          {(order.items || []).map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
              <div>
                <span className="font-medium text-slate-900">{item.product_name}</span>
                <span className="ml-2 text-slate-500">
                  × {item.quantity} ({formatINR(item.price)})
                </span>
              </div>
              <span className="font-semibold text-slate-900">{formatINR(item.subtotal)}</span>
            </li>
          ))}
        </ul>

        {order.shipping_address && (
          <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">Shipping address:</span>{' '}
            {order.shipping_address}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-lg font-bold text-slate-900">
          <span>Total Payable</span>
          <span>{formatINR(order.total_amount)}</span>
        </div>
      </div>

      {/* Payment result or simulated gateway card */}
      {isPaid ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-emerald-950">Payment Successful!</h2>
          <p className="mt-1 text-sm text-emerald-800">
            Your order #{order.id} for {formatINR(order.total_amount)} has been paid.
          </p>

          {paidResult && (
            <div className="mx-auto mt-4 max-w-md rounded-xl border border-emerald-200 bg-white/80 p-3 text-left text-xs text-slate-600">
              <p>
                <span className="font-semibold text-slate-800">Gateway Order ID:</span>{' '}
                {paidResult.gateway_order_id}
              </p>
              <p className="mt-1">
                <span className="font-semibold text-slate-800">Payment Status:</span>{' '}
                <span className="capitalize">{paidResult.status}</span>
              </p>
            </div>
          )}

          <Link
            to="/orders"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            View my orders
          </Link>
        </div>
      ) : !isPending ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm text-slate-600">
            This order has status <span className="font-semibold capitalize">{order.status}</span> and cannot be paid.
          </p>
          <Link
            to="/orders"
            className="mt-4 inline-flex rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Go to my orders
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <CreditCard className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Test payment (simulated gateway)
                </h2>
                <p className="text-xs text-slate-500">
                  Runs create, simulated checkout, and signature verification in one click.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              <Lock className="h-3.5 w-3.5" />
              Sandbox Mode
            </span>
          </div>

          {paymentError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{paymentError}</span>
            </div>
          )}

          {paying && stepLabel && (
            <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3 text-sm font-medium text-indigo-800">
              <Spinner size="sm" className="text-brand-600" />
              <span>{stepLabel}</span>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              No real money will be charged in this simulated payment flow.
            </p>
            <button
              type="button"
              disabled={paying}
              onClick={handlePay}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {paying ? (
                <>
                  <Spinner size="sm" />
                  <span>Processing payment...</span>
                </>
              ) : (
                <span>Pay {formatINR(order.total_amount)}</span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

