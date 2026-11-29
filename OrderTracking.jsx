// src/pages/OrderTracking/OrderTracking.jsx
import React, { useState, useEffect } from 'react';
import TrackingTimeline from './TrackingTimeline';
import ProductRecommender from '../../components/ProductRecommender/ProductRecommender';

export default function OrderTracking({ currentUser, onAddToCart }) {
  const [searchCode, setSearchCode] = useState('');
  const [myOrders, setMyOrders] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const syncOrdersFromStorage = () => {
    const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');

    if (currentUser?.email) {
      const userFiltered = allOrders.filter(
        (o) =>
          o.customerEmail?.toLowerCase() === currentUser.email.toLowerCase() ||
          o.email?.toLowerCase() === currentUser.email.toLowerCase()
      );
      setMyOrders(userFiltered);

      if (activeOrder) {
        const refreshed = allOrders.find((o) => o.id === activeOrder.id);
        if (refreshed) setActiveOrder(refreshed);
      } else if (userFiltered.length > 0) {
        setActiveOrder(userFiltered[0]);
      }
    } else if (activeOrder) {
      const refreshed = allOrders.find((o) => o.id === activeOrder.id);
      if (refreshed) setActiveOrder(refreshed);
    }
  };

  useEffect(() => {
    syncOrdersFromStorage();
    window.addEventListener('storage', syncOrdersFromStorage);
    return () => window.removeEventListener('storage', syncOrdersFromStorage);
  }, [currentUser]);

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!searchCode.trim()) return;

    const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');
    const found = allOrders.find(
      (o) => String(o.id).toLowerCase() === searchCode.trim().toLowerCase()
    );

    if (found) {
      setActiveOrder(found);
    } else {
      setErrorMsg('Không tìm thấy mã đơn hàng này. Vui lòng kiểm tra lại!');
    }
  };

  const handleUpdateOrderStatus = (orderId, newStatus) => {
    const confirmText =
      newStatus === 'cancelled'
        ? 'Bạn chắc chắn muốn hủy đơn này? Số lượng hàng sẽ được hoàn lại kho.'
        : 'Xác nhận bạn đã nhận được hàng thành công?';
    if (!window.confirm(confirmText)) return;

    const allOrders = JSON.parse(localStorage.getItem('orders') || '[]');
    const allProducts = JSON.parse(localStorage.getItem('products') || '[]');

    const orderIdx = allOrders.findIndex((o) => o.id === orderId);
    if (orderIdx === -1) return;

    const targetOrder = allOrders[orderIdx];
    const prevStatus = targetOrder.status;

    targetOrder.status = newStatus;
    targetOrder.updatedAt = new Date().toISOString();
    allOrders[orderIdx] = targetOrder;

    if (Array.isArray(targetOrder.items)) {
      targetOrder.items.forEach((item) => {
        const pIdx = allProducts.findIndex(
          (p) => p.id === (item.productId || item.id)
        );
        if (pIdx !== -1) {
          if (newStatus === 'cancelled' && prevStatus !== 'cancelled') {
            allProducts[pIdx].stock = (allProducts[pIdx].stock || 0) + (item.quantity || 1);
          }
          if (newStatus === 'completed' && prevStatus !== 'completed') {
            allProducts[pIdx].soldCount = (allProducts[pIdx].soldCount || 0) + (item.quantity || 1);
          }
        }
      });
    }

    localStorage.setItem('orders', JSON.stringify(allOrders));
    localStorage.setItem('products', JSON.stringify(allProducts));

    window.dispatchEvent(new Event('storage'));
    syncOrdersFromStorage();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50/60 via-orange-50/40 to-emerald-50/60 py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-xs uppercase font-bold tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                PetCareJoy Tracking
              </span>
              <h1 className="text-2xl font-black text-slate-800 mt-2">
                Theo Dõi Đơn Hàng
              </h1>
            </div>
            {currentUser && (
              <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2 rounded-2xl font-semibold">
                👤 Tài khoản: {currentUser.name} ({currentUser.email})
              </div>
            )}
          </div>

          <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Nhập mã đơn hàng của bạn (VD: ORD-1024)..."
              className="flex-1 px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all text-slate-800"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-lime-500 hover:bg-lime-600 text-white font-extrabold text-sm rounded-xl shadow-sm transition-all cursor-pointer"
            >
              🔍 Tra Cứu Đơn
            </button>
          </form>

          {errorMsg && (
            <p className="text-xs font-semibold text-red-500 mt-2">{errorMsg}</p>
          )}

          {currentUser && myOrders.length > 0 && (
            <div className="mt-5 pt-5 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5">
                Lịch sử đơn hàng của bạn ({myOrders.length} đơn):
              </p>
              <div className="flex flex-wrap gap-2">
                {myOrders.map((ord) => (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => setActiveOrder(ord)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      activeOrder?.id === ord.id
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                    }`}
                  >
                    #{ord.id} • {(ord.totalAmount || 0).toLocaleString('vi-VN')}đ
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {activeOrder ? (
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 md:p-8">
            <div className="flex flex-wrap justify-between items-start gap-4 pb-5 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-extrabold text-slate-800">
                  Chi tiết đơn hàng <span className="text-orange-500">#{activeOrder.id}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Người nhận: <strong className="text-slate-700">{activeOrder.customerName || currentUser?.name || 'Khách hàng'}</strong>
                  {activeOrder.phone && ` • SĐT: ${activeOrder.phone}`}
                </p>
                {activeOrder.address && (
                  <p className="text-xs text-slate-500 mt-0.5">Địa chỉ: {activeOrder.address}</p>
                )}
              </div>
              <div className="text-left sm:text-right">
                <span className="text-xs text-slate-400 font-semibold">Tổng thanh toán</span>
                <p className="text-xl font-black text-emerald-600">
                  {(activeOrder.totalAmount || 0).toLocaleString('vi-VN')}đ
                </p>
              </div>
            </div>

            <TrackingTimeline
              status={activeOrder.status}
              updatedAt={activeOrder.updatedAt || activeOrder.createdAt}
            />

            <div className="mt-4 pt-4 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Sản phẩm & Thú cưng đã đặt
              </h3>
              <div className="space-y-2.5">
                {activeOrder.items?.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 border border-slate-100 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">🐾</span>
                      <div>
                        <p className="font-bold text-slate-800">{item.name}</p>
                        <p className="text-xs text-slate-500">Số lượng: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-extrabold text-slate-700">
                      {((item.price || 0) * (item.quantity || 1)).toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end gap-3">
              {activeOrder.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => handleUpdateOrderStatus(activeOrder.id, 'cancelled')}
                  className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors cursor-pointer"
                >
                  Hủy đơn hàng
                </button>
              )}
              {activeOrder.status === 'shipping' && (
                <button
                  type="button"
                  onClick={() => handleUpdateOrderStatus(activeOrder.id, 'completed')}
                  className="px-5 py-2.5 rounded-xl bg-lime-500 hover:bg-lime-600 text-white text-xs font-extrabold shadow-sm transition-colors cursor-pointer"
                >
                  ✓ Đã nhận được hàng
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-slate-200/90 p-8 text-center text-slate-500 text-sm">
            Nhập mã đơn hàng ở trên hoặc đăng nhập để xem tiến trình giao hàng của bạn 🐾
          </div>
        )}

        <ProductRecommender
          baseItems={activeOrder?.items || []}
          onAddToCart={onAddToCart}
        />
      </div>
    </div>
  );
}
