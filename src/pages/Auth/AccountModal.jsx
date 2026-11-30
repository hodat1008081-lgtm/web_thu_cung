// src/pages/Auth/AccountModal.jsx
// Hồ sơ tài khoản khách hàng & lịch sử đơn hàng đồng bộ với Checkout & Admin
import { useState } from 'react';
import { formatCurrency } from '../../data/products';

const STATUS_BADGE = {
  pending: { label: '⏳ Chờ xác nhận', bg: '#fef3c7', color: '#b45309' },
  shipping: { label: '🚐 Đang giao', bg: '#dbeafe', color: '#1d4ed8' },
  completed: { label: '✓ Hoàn thành', bg: '#dcfce7', color: '#15803d' },
  cancelled: { label: '✕ Đã hủy', bg: '#fee2e2', color: '#b91c1c' },
};

const PAYMENT_STATUS_LABEL = {
  paid: 'Đã thanh toán',
  paid_pending_verify: 'Đã CK (Chờ đối soát)',
  awaiting_payment: 'Chờ quét QR',
  pending_cod: 'Thanh toán khi nhận (COD)',
};

export default function AccountModal({
  isOpen,
  onClose,
  currentUser,
  orders = [],
  virtualPetPoints = 0,
  onUpdateProfile,
  onTrackOrder,
}) {
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [address, setAddress] = useState(currentUser?.address || '');
  const [savedNotice, setSavedNotice] = useState(false);

  if (!isOpen || !currentUser) return null;

  const normalizePhone = (p) => String(p || '').replace(/[\s.-]/g, '');

  // Lọc đơn hàng của tài khoản hiện tại theo userId, email hoặc SĐT
  const myOrders = orders.filter((o) => {
    if (currentUser.id && o.userId && o.userId === currentUser.id) return true;
    if (
      currentUser.email &&
      o.customerEmail &&
      o.customerEmail.toLowerCase() === currentUser.email.toLowerCase()
    ) {
      return true;
    }
    if (
      currentUser.phone &&
      o.phone &&
      normalizePhone(o.phone) === normalizePhone(currentUser.phone)
    ) {
      return true;
    }
    return false;
  });

  const totalSpent = myOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (o.totalAmount || o.totalPrice || 0), 0);

  const handleSave = (e) => {
    e.preventDefault();
    if (onUpdateProfile) {
      onUpdateProfile({ phone: phone.trim(), address: address.trim() });
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content-box"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '680px', maxHeight: '88vh', overflowY: 'auto' }}
      >
        <button className="modal-close-btn" onClick={onClose} title="Đóng">
          ✕
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '20px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              background: currentUser.role === 'admin' ? '#ff6b35' : '#10b981',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
            }}
          >
            {currentUser.role === 'admin' ? '👑' : '👤'}
          </div>
          <div>
            <h3 className="modal-title" style={{ margin: 0, textAlign: 'left' }}>
              {currentUser.name}
            </h3>
            <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
              {currentUser.email} •{' '}
              <strong style={{ color: currentUser.role === 'admin' ? '#ff6b35' : '#10b981' }}>
                {currentUser.role === 'admin' ? 'Quản Trị Viên' : 'Khách Hàng Thành Viên'}
              </strong>
            </div>
          </div>
        </div>

        {/* Thống kê nhanh tài khoản */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Đơn hàng của bạn</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#1e293b' }}>{myOrders.length} đơn</div>
          </div>
          <div style={{ background: '#fff7ed', padding: '12px', borderRadius: '12px', border: '1px solid #fed7aa' }}>
            <div style={{ fontSize: '0.75rem', color: '#9a3412' }}>Tổng giá trị đã đặt</div>
            <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#ff6b35' }}>
              {formatCurrency(totalSpent)}
            </div>
          </div>
          <div style={{ background: '#ecfdf5', padding: '12px', borderRadius: '12px', border: '1px solid #bbf7d0' }}>
            <div style={{ fontSize: '0.75rem', color: '#166534' }}>Điểm PetCare Joy</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#10b981' }}>{virtualPetPoints} điểm</div>
          </div>
        </div>

        {/* Cập nhật thông tin giao hàng mặc định */}
        <form
          onSubmit={handleSave}
          style={{
            background: '#f8fafc',
            padding: '16px',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            marginBottom: '22px',
          }}
        >
          <div style={{ fontWeight: '700', fontSize: '0.92rem', color: '#1e293b', marginBottom: '10px' }}>
            Thông Tin Liên Hệ & Giao Hàng Mặc Định
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '10px', marginBottom: '10px' }}>
            <input
              type="tel"
              className="form-input"
              placeholder="Số điện thoại"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Địa chỉ nhận hàng mặc định"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.78rem', color: '#16a34a', fontWeight: '600' }}>
              {savedNotice ? '✓ Đã đồng bộ hồ sơ tài khoản & Checkout!' : ''}
            </span>
            <button type="submit" className="btn-secondary-cta" style={{ padding: '6px 14px', fontSize: '0.82rem' }}>
              Lưu thông tin
            </button>
          </div>
        </form>

        {/* Lịch sử đơn hàng đồng bộ */}
        <div>
          <h4 style={{ fontSize: '1rem', fontWeight: '800', color: '#1e293b', marginBottom: '12px' }}>
            📦 Lịch Sử Đơn Hàng Của Tôi ({myOrders.length})
          </h4>
          {myOrders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: '#64748b', background: '#f8fafc', borderRadius: '12px' }}>
              Bạn chưa có đơn hàng nào được gắn với tài khoản này.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {myOrders.map((o) => {
                const st = STATUS_BADGE[o.status] || STATUS_BADGE.pending;
                const payText = PAYMENT_STATUS_LABEL[o.paymentStatus] || o.paymentMethod || 'COD';
                return (
                  <div
                    key={o.id}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '12px 14px',
                      background: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '200px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#ff6b35', fontSize: '0.9rem' }}>{o.id}</strong>
                        <span
                          style={{
                            background: st.bg,
                            color: st.color,
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            padding: '2px 8px',
                            borderRadius: '999px',
                          }}
                        >
                          {st.label}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: '#1e293b', fontWeight: '600', marginTop: '4px' }}>
                        {o.petName || o.items?.map((it) => it.name).join(', ')}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>
                        {o.createdAt} • {o.paymentMethod} ({payText})
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: '800', color: '#1e293b', fontSize: '0.96rem' }}>
                        {formatCurrency(o.totalAmount || o.totalPrice || 0)}
                      </div>
                      {onTrackOrder && (
                        <button
                          type="button"
                          onClick={() => {
                            onTrackOrder(o.id);
                            onClose();
                          }}
                          style={{
                            marginTop: '6px',
                            background: '#fff1eb',
                            color: '#ff6b35',
                            border: '1px solid #fed7aa',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '0.76rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                          }}
                        >
                          Theo dõi đơn →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
