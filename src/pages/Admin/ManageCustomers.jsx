// src/pages/Admin/ManageCustomers.jsx
// Quản lý tài khoản khách hàng & thống kê mua hàng đồng bộ với Auth và Orders
import { useState } from 'react';
import { formatCurrency } from '../../data/products';

const normalizePhone = (p) => String(p || '').replace(/[\s.-]/g, '');

export default function ManageCustomers({
  users = [],
  orders = [],
  onToggleUserLock,
}) {
  const [searchKeyword, setSearchKeyword] = useState('');

  const customerAccounts = users.filter((u) => u.role !== 'admin');

  const getCustomerStats = (user) => {
    const matchedOrders = orders.filter((o) => {
      if (user.id && o.userId && o.userId === user.id) return true;
      if (
        user.email &&
        o.customerEmail &&
        o.customerEmail.toLowerCase() === user.email.toLowerCase()
      ) {
        return true;
      }
      if (
        user.phone &&
        o.phone &&
        normalizePhone(o.phone) === normalizePhone(user.phone)
      ) {
        return true;
      }
      return false;
    });

    const activeOrders = matchedOrders.filter((o) => o.status !== 'cancelled');
    const totalSpent = activeOrders.reduce(
      (sum, o) => sum + (o.totalAmount || o.totalPrice || 0),
      0
    );

    return {
      orderCount: matchedOrders.length,
      completedCount: matchedOrders.filter((o) => o.status === 'completed').length,
      totalSpent,
    };
  };

  // Tìm các đơn hàng của khách vãng lai chưa khớp với tài khoản đã đăng ký
  const guestOrders = orders.filter((o) => {
    return !customerAccounts.some((u) => {
      if (u.id && o.userId && o.userId === u.id) return true;
      if (
        u.email &&
        o.customerEmail &&
        o.customerEmail.toLowerCase() === u.email.toLowerCase()
      ) {
        return true;
      }
      if (u.phone && o.phone && normalizePhone(o.phone) === normalizePhone(u.phone)) {
        return true;
      }
      return false;
    });
  });

  const cleanSearch = searchKeyword.toLowerCase().trim();
  const filteredAccounts = customerAccounts.filter((u) => {
    if (!cleanSearch) return true;
    return (
      u.name?.toLowerCase().includes(cleanSearch) ||
      u.email?.toLowerCase().includes(cleanSearch) ||
      u.phone?.toLowerCase().includes(cleanSearch)
    );
  });

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#1e293b' }}>
            Quản Lý Tài Khoản Khách Hàng ({customerAccounts.length})
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
            Theo dõi thông tin thành viên, lịch sử chi tiêu và trạng thái hoạt động tài khoản
          </p>
        </div>

        <input
          type="text"
          placeholder="Tìm tên, email, SĐT khách hàng..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          style={{
            padding: '8px 14px',
            borderRadius: '10px',
            border: '1px solid #cbd5e1',
            fontSize: '0.85rem',
            minWidth: '250px',
          }}
        />
      </div>

      <div style={{ overflowX: 'auto', background: '#ffffff', borderRadius: '16px', border: '1px solid #f1f5f9', marginBottom: '24px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#475569' }}>
              <th style={{ padding: '12px 16px' }}>Khách hàng</th>
              <th style={{ padding: '12px 16px' }}>Email & SĐT</th>
              <th style={{ padding: '12px 16px' }}>Ngày tham gia</th>
              <th style={{ padding: '12px 16px' }}>Số đơn đã đặt</th>
              <th style={{ padding: '12px 16px' }}>Tổng chi tiêu</th>
              <th style={{ padding: '12px 16px' }}>Trạng thái</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Quản lý</th>
            </tr>
          </thead>
          <tbody>
            {filteredAccounts.length === 0 ? (
              <tr>
                <td colSpan="7" style={{ padding: '32px', textAlign: 'center', color: '#94a3b8' }}>
                  Không tìm thấy tài khoản khách hàng phù hợp.
                </td>
              </tr>
            ) : (
              filteredAccounts.map((u) => {
                const stats = getCustomerStats(u);
                const isLocked = u.status === 'locked';
                return (
                  <tr key={u.id || u.email} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <strong style={{ color: '#1e293b' }}>{u.name}</strong>
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>{u.id || 'Thành viên'}</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ color: '#334155', fontWeight: '600' }}>{u.email}</div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{u.phone || 'Chưa cập nhật SĐT'}</div>
                    </td>
                    <td style={{ padding: '14px 16px', color: '#64748b' }}>
                      {u.createdAt || 'Hôm nay'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <strong>{stats.orderCount}</strong> đơn
                      <div style={{ fontSize: '0.74rem', color: '#10b981' }}>
                        ({stats.completedCount} hoàn thành)
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: '800', color: '#ff6b35' }}>
                      {formatCurrency(stats.totalSpent)}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {isLocked ? (
                        <span style={{ background: '#fee2e2', color: '#b91c1c', padding: '4px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: '700' }}>
                          🔒 Đã khóa
                        </span>
                      ) : (
                        <span style={{ background: '#dcfce7', color: '#15803d', padding: '4px 10px', borderRadius: '999px', fontSize: '0.76rem', fontWeight: '700' }}>
                          ✓ Hoạt động
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      {onToggleUserLock && (
                        <button
                          type="button"
                          onClick={() => onToggleUserLock(u.id)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            fontSize: '0.78rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            background: isLocked ? '#dcfce7' : '#fee2e2',
                            color: isLocked ? '#15803d' : '#b91c1c',
                            border: 'none',
                          }}
                        >
                          {isLocked ? '🔓 Mở khóa' : '🔒 Khóa TK'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {guestOrders.length > 0 && (
        <div style={{ background: '#f8fafc', padding: '16px 20px', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
          <h4 style={{ fontSize: '0.96rem', fontWeight: '700', color: '#1e293b', marginBottom: '10px' }}>
            🛍️ Khách Đặt Hàng Chưa Đăng Ký Tài Khoản ({guestOrders.length} đơn)
          </h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {guestOrders.map((o) => (
              <div
                key={o.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '8px 12px',
                  fontSize: '0.82rem',
                }}
              >
                <strong>{o.customerName}</strong> ({o.phone}) •{' '}
                <span style={{ color: '#ff6b35', fontWeight: '700' }}>
                  {formatCurrency(o.totalAmount || o.totalPrice || 0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
