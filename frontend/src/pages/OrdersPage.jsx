import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Package, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { cancelOrder, fetchOrders } from '../api/orders';
import Pagination from '../components/Pagination';
import { OrdersSkeleton } from '../components/Skeletons';
import Spinner from '../components/Spinner';
import StatusBadge from '../components/StatusBadge';
import { parseApiError } from '../utils/errors';
import { formatDate, formatINR } from '../utils/format';

export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const [ordersData, setOrdersData] = useState({
    count: 0,
    next: null,
    previous: null,
    results: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchOrders(page);
      setOrdersData(data);
    } catch (err) {
      const msg = parseApiError(err, 'Failed to load orders.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const updated = await cancelOrder(orderId);
      setOrdersData((prev) => ({
        ...prev,
        results: prev.results.map((order) =>
          order.id === orderId ? updated : order
        ),
      }));
      toast.success(`Order #${orderId} cancelled.`);
    } catch (err) {
      toast.error(parseApiError(err, 'Unable to cancel order.'));
    } finally {
      setCancellingId(null);
    }
  };

  const orders = ordersData?.results || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          My Orders
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Track order statuses, complete pending payments, or cancel pending orders.
        </p>
      </div>

      {loading ? (
        <OrdersSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <p className="text-sm font-medium text-rose-700">{error}</p>
          <button
            type="button"
            onClick={loadOrders}
            className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Package className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">No orders yet</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Once you place an order, you can view its items and payment status here.
          </p>
          <Link
            to="/"
            className="mt-5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            Start shopping
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {orders.map((order) => {
              const isPending = order.status?.toLowerCase() === 'pending';
              const isCancelling = cancellingId === order.id;

              return (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  {/* Order header */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
                    <div className="flex flex-wrap items-center gap-4">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                          Order
                        </p>
                        <p className="text-base font-bold text-slate-900">#{order.id}</p>
                      </div>
                      <div className="h-8 w-px bg-slate-200" />
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                          Placed on
                        </p>
                        <p className="text-sm font-medium text-slate-700">
                          {formatDate(order.created_at)}
                        </p>
                      </div>
                      <div className="h-8 w-px bg-slate-200" />
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                          Total
                        </p>
                        <p className="text-base font-bold text-slate-900">
                          {formatINR(order.total_amount)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <StatusBadge status={order.status} />
                      {isPending && (
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/orders/${order.id}/pay`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Pay now
                          </Link>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => handleCancelOrder(order.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isCancelling ? (
                              <>
                                <Spinner size="sm" />
                                <span>Cancelling...</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Cancel</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Items & address */}
                  <div className="px-6 py-4">
                    <ul className="divide-y divide-slate-100 text-sm">
                      {(order.items || []).map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-4 py-2.5"
                        >
                          <div>
                            <span className="font-medium text-slate-900">
                              {item.product_name}
                            </span>
                            <span className="ml-2 text-slate-500">
                              × {item.quantity} ({formatINR(item.price)} each)
                            </span>
                          </div>
                          <span className="font-semibold text-slate-900">
                            {formatINR(item.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.shipping_address && (
                      <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">Shipping to:</span>{' '}
                        {order.shipping_address}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalCount={ordersData.count}
            pageSize={10}
            hasNext={Boolean(ordersData.next)}
            hasPrevious={Boolean(ordersData.previous)}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}
    </div>
  );
}

