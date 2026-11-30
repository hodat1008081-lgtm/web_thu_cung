// src/pages/Admin/AdminDashboard.jsx
// Nhiệm vụ: Đạt & Nhóm - Bảng Điều Khiển Quản Trị Viên & Thống Kê Đồng Bộ Kho, Doanh Số, Khách Hàng
import { useState } from 'react';
import ManageProducts from './ManageProducts';
import ManageOrders from './ManageOrders';
import ManageCustomers from './ManageCustomers';
import { formatCurrency } from '../../data/products';

const normalizePhone = (p) => String(p || '').replace(/[\s.-]/g, '');

export default function AdminDashboard({
  products = [],
  orders = [],
  users = [],
  onUpdateOrderStatus,
  onVerifyPayment,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onToggleUserLock,
  onBackToStore,
}) {
  const [activeAdminTab, setActiveAdminTab] = useState('overview'); // 'overview' | 'orders' | 'products' | 'customers'

  // 1. Tổng doanh thu (CHỈ tính các đơn "Hoàn thành") & doanh số dự kiến
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const totalRevenue = completedOrders.reduce(
    (sum, o) => sum + (o.totalAmount || o.totalPrice || 0),
    0
  );
  const pipelineRevenue = orders
    .filter((o) => o.status === 'pending' || o.status === 'shipping')
    .reduce((sum, o) => sum + (o.totalAmount || o.totalPrice || 0), 0);

  // 2. Số đơn chờ xử lý ("Chờ xác nhận" / pending)
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

  // 3. Tổng số sản phẩm & tồn kho
  const totalProductsCount = products.length;
  const totalStockUnits = products.reduce((sum, p) => sum + Number(p.stock ?? 0), 0);
  const lowOrOutCount = products.filter((p) => Number(p.stock ?? 0) <= 3).length;

  // 4. Tổng số khách hàng (tài khoản khách + khách đặt hàng vãng lai chưa có tài khoản)
  const customerAccounts = users.filter((u) => u.role !== 'admin');
  const guestCustomerKeys = new Set(
    orders
      .filter(
        (o) =>
          !customerAccounts.some(
            (u) =>
              (u.id && o.userId === u.id) ||
              (u.email && o.customerEmail && u.email.toLowerCase() === o.customerEmail.toLowerCase()) ||
              (u.phone && o.phone && normalizePhone(u.phone) === normalizePhone(o.phone))
          )
      )
      .map((o) => normalizePhone(o.phone) || o.customerName)
      .filter(Boolean)
  );
  const totalCustomersCount = customerAccounts.length + guestCustomerKeys.size;

  // 5. Top sản phẩm bán chạy tính động từ products & orders
  const topSellingProducts = [...products]
    .sort((a, b) => Number(b.sold ?? 0) - Number(a.sold ?? 0))
    .slice(0, 5);

  // 6. Doanh số theo phương thức thanh toán (tính trên đơn không hủy)
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const getMethodKey = (o) => {
    if (o.paymentMethodId) return o.paymentMethodId;
    const label = (o.paymentMethod || '').toLowerCase();
    if (label.includes('momo')) return 'momo';
    if (label.includes('qr')) return 'qr';
    return 'cod';
  };
  const methodBreakdown = [
    { key: 'cod', label: '💵 Thanh toán khi nhận (COD)', color: '#16a34a' },
    { key: 'qr', label: '🏦 Chuyển khoản VietQR', color: '#2563eb' },
    { key: 'momo', label: '👛 Ví MoMo (VietQR)', color: '#d82d8b' },
  ].map((m) => {
    const list = activeOrders.filter((o) => getMethodKey(o) === m.key);
    const amount = list.reduce((sum, o) => sum + (o.totalAmount || o.totalPrice || 0), 0);
    return { ...m, count: list.length, amount };
  });

  return (
    <div className="container" style={{ padding: '30px 20px 80px' }}>
      {/* Top Header của Admin */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#ff6b35', fontWeight: '800', fontSize: '0.88rem' }}>
            <span>👑</span> BẢNG ĐIỀU KHIỂN QUẢN TRỊ VIÊN (ROLE: ADMIN)
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '800', color: '#1e293b', marginTop: '2px' }}>
            Hệ Thống Quản Lý PetCare Joy
          </h2>
        </div>

        {onBackToStore && (
          <button className="btn-secondary-cta" onClick={onBackToStore}>
            ← Quay về Giao Diện Khách Hàng
          </button>
        )}
      </div>

      {/* 4 THẺ KPI THỐNG KÊ ĐỒNG BỘ */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '18px',
          marginBottom: '32px',
        }}
      >
        {/* KPI 1: Tổng doanh thu */}
        <div
          className="trust-card"
          style={{
            borderLeft: '5px solid #10b981',
            background: '#ffffff',
            boxShadow: '0 4px 20px rgba(16, 185, 129, 0.08)',
          }}
        >
          <div className="trust-icon-box green">💰</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '600' }}>
              Tổng doanh thu (Đơn Hoàn thành)
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#1e293b', marginTop: '2px' }}>
              {formatCurrency(totalRevenue)}
            </div>
            <div style={{ fontSize: '0.73rem', color: '#10b981', fontWeight: '700', marginTop: '4px' }}>
              ✓ {completedOrders.length} đơn hoàn tất • Dự kiến +{formatCurrency(pipelineRevenue)}
            </div>
          </div>
        </div>

        {/* KPI 2: Số đơn chờ xử lý */}
        <div
          className="trust-card"
          style={{
            borderLeft: '5px solid #ff6b35',
            background: '#ffffff',
            boxShadow: '0 4px 20px rgba(255, 107, 53, 0.08)',
          }}
        >
          <div className="trust-icon-box orange">⏳</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '600' }}>
              Số đơn chờ xử lý
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#ff6b35', marginTop: '2px' }}>
              {pendingOrdersCount} đơn
            </div>
            <div style={{ fontSize: '0.73rem', color: pendingOrdersCount > 0 ? '#ea580c' : '#64748b', fontWeight: '700', marginTop: '4px' }}>
              {pendingOrdersCount > 0 ? '⚡ Cần duyệt xuất chuồng ngay' : 'Đã duyệt toàn bộ'}
            </div>
          </div>
        </div>

        {/* KPI 3: Sản phẩm & Tồn kho */}
        <div
          className="trust-card"
          style={{
            borderLeft: '5px solid #3b82f6',
            background: '#ffffff',
            boxShadow: '0 4px 20px rgba(59, 130, 246, 0.08)',
          }}
        >
          <div className="trust-icon-box blue">🐶</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '600' }}>
              Kho hàng & Sản phẩm
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#1e293b', marginTop: '2px' }}>
              {totalProductsCount} SP • {totalStockUnits} tồn
            </div>
            <div style={{ fontSize: '0.73rem', color: lowOrOutCount > 0 ? '#d97706' : '#3b82f6', fontWeight: '700', marginTop: '4px' }}>
              {lowOrOutCount > 0 ? `⚠ ${lowOrOutCount} sản phẩm sắp/hết hàng` : 'Kho hàng ổn định'}
            </div>
          </div>
        </div>

        {/* KPI 4: Tổng số khách hàng */}
        <div
          className="trust-card"
          style={{
            borderLeft: '5px solid #8b5cf6',
            background: '#ffffff',
            boxShadow: '0 4px 20px rgba(139, 92, 246, 0.08)',
          }}
        >
          <div className="trust-icon-box purple">👥</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '600' }}>
              Tổng số khách hàng
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#1e293b', marginTop: '2px' }}>
              {totalCustomersCount} khách hàng
            </div>
            <div style={{ fontSize: '0.73rem', color: '#8b5cf6', fontWeight: '700', marginTop: '4px' }}>
              {customerAccounts.length} tài khoản • {guestCustomerKeys.size} khách vãng lai
            </div>
          </div>
        </div>
      </div>

      {/* Tabs chuyển đổi */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '28px', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px', flexWrap: 'wrap' }}>
        <button
          className={`tab-btn ${activeAdminTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveAdminTab('overview')}
        >
          📊 Báo Cáo Tổng Quan
        </button>
        <button
          className={`tab-btn ${activeAdminTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveAdminTab('orders')}
          style={{ position: 'relative' }}
        >
          📦 Quản Lý Đơn Hàng ({orders.length})
          {pendingOrdersCount > 0 && (
            <span
              style={{
                marginLeft: '6px',
                background: '#ff6b35',
                color: '#fff',
                fontSize: '0.7rem',
                padding: '2px 6px',
                borderRadius: '10px',
                fontWeight: '800',
              }}
            >
              {pendingOrdersCount}
            </span>
          )}
        </button>
        <button
          className={`tab-btn ${activeAdminTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveAdminTab('products')}
        >
          🐶 Quản Lý Kho & SP ({products.length})
        </button>
        <button
          className={`tab-btn ${activeAdminTab === 'customers' ? 'active' : ''}`}
          onClick={() => setActiveAdminTab('customers')}
        >
          👥 Quản Lý Khách Hàng ({customerAccounts.length})
        </button>
      </div>

      {/* Tab 1: Tổng quan */}
      {activeAdminTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          {/* Hoạt động cần xử lý ngay */}
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '20px', border: '1px solid #f1f5f9', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '14px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>⚡</span> Trạng Thái Đơn Hàng Cần Xử Lý
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#fff7ed', borderRadius: '10px', borderLeft: '4px solid #ff6b35' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: '600', color: '#9a3412' }}>Đơn hàng chờ xác nhận:</span>
                <strong style={{ color: '#ff6b35' }}>{pendingOrdersCount} đơn</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#eff6ff', borderRadius: '10px', borderLeft: '4px solid #3b82f6' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: '600', color: '#1e40af' }}>Đang vận chuyển máy lạnh:</span>
                <strong style={{ color: '#2563eb' }}>{orders.filter((o) => o.status === 'shipping').length} đơn</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#ecfdf5', borderRadius: '10px', borderLeft: '4px solid #10b981' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: '600', color: '#065f46' }}>Đã bàn giao thành công:</span>
                <strong style={{ color: '#10b981' }}>{completedOrders.length} đơn</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: '#fef2f2', borderRadius: '10px', borderLeft: '4px solid #ef4444' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: '600', color: '#991b1b' }}>Đơn đã hủy:</span>
                <strong style={{ color: '#ef4444' }}>{orders.filter((o) => o.status === 'cancelled').length} đơn</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveAdminTab('orders')}
              className="btn-primary-cta"
              style={{ width: '100%', marginTop: '18px', padding: '10px', fontSize: '0.88rem' }}
            >
              📦 Chuyển Sang Quản Lý Đơn Hàng
            </button>
          </div>

          {/* Doanh số theo kênh thanh toán */}
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '20px', border: '1px solid #f1f5f9', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '14px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>💳</span> Doanh Số Theo Cổng Thanh Toán
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {methodBreakdown.map((m) => (
                <div
                  key={m.key}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 14px',
                    background: '#f8fafc',
                    borderRadius: '10px',
                    borderLeft: `4px solid ${m.color}`,
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.88rem', fontWeight: '700', color: '#1e293b' }}>{m.label}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{m.count} đơn hợp lệ</div>
                  </div>
                  <strong style={{ color: m.color, fontSize: '0.96rem' }}>
                    {formatCurrency(m.amount)}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          {/* Top Sản Phẩm & Thú Cưng Bán Chạy (Đồng bộ dữ liệu thực) */}
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '20px', border: '1px solid #f1f5f9', boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '14px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🏆</span> Top Sản Phẩm Bán Chạy (Đồng Bộ Kho)
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {topSellingProducts.map((item, idx) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 10px',
                    background: '#f8fafc',
                    borderRadius: '10px',
                    gap: '10px',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.86rem', fontWeight: '700', color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      #{idx + 1} {item.name}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      Còn kho: <strong>{item.stock ?? 0}</strong> • {formatCurrency(item.price)}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.78rem', fontWeight: '800', color: '#ff6b35', whiteSpace: 'nowrap' }}>
                    Đã bán {item.sold ?? 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Quản lý Đơn hàng */}
      {activeAdminTab === 'orders' && (
        <ManageOrders
          orders={orders}
          onUpdateOrderStatus={onUpdateOrderStatus}
          onVerifyPayment={onVerifyPayment}
        />
      )}

      {/* Tab 3: Quản lý Kho & Sản phẩm */}
      {activeAdminTab === 'products' && (
        <ManageProducts
          products={products}
          onAddProduct={onAddProduct}
          onUpdateProduct={onUpdateProduct}
          onDeleteProduct={onDeleteProduct}
        />
      )}

      {/* Tab 4: Quản lý Khách hàng */}
      {activeAdminTab === 'customers' && (
        <ManageCustomers
          users={users}
          orders={orders}
          onToggleUserLock={onToggleUserLock}
        />
      )}
    </div>
  );
}
