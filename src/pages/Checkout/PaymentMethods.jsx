// src/pages/Checkout/PaymentMethods.jsx
// Nhiệm vụ: Hiển - Tích hợp các cổng thanh toán, Voucher & Xác nhận đặt hàng (StoreContext)
import { useState } from 'react';
import { formatCurrency } from '../../data/products';
import { useStore } from '../../context/StoreContext';

export default function PaymentMethods({
  cartItems = [],
  customerInfo = {},
  onConfirmOrder,
  onBackToForm,
  onRequireLogin,
}) {
  const { currentUser } = useStore();
  const [selectedMethod, setSelectedMethod] = useState('cod');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  // Quản lý voucher / mã giảm giá
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherMessage, setVoucherMessage] = useState(null);

  // Form thẻ tín dụng
  const [cardInfo, setCardInfo] = useState({
    number: '',
    name: '',
    expiry: '',
    cvv: '',
  });

  // Danh sách voucher hỗ trợ
  const AVAILABLE_VOUCHERS = [
    {
      code: 'PETJOY10',
      label: 'Giảm 10%',
      desc: 'Giảm 10% giá trị đơn hàng (Tối đa 250.000₫)',
      type: 'percent',
      value: 10,
      max: 250000,
    },
    {
      code: 'FREESHIP',
      label: 'Free Ship',
      desc: 'Miễn phí vận chuyển xe điều hòa toàn quốc',
      type: 'shipping',
    },
    {
      code: 'CHAOBANMOI',
      label: 'Giảm 50K',
      desc: 'Giảm ngay 50.000₫ cho ba mẹ đón bé đầu tiên',
      type: 'fixed',
      value: 50000,
    },
  ];

  // Tính toán chi phí
  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const rawShippingFee = totalPrice >= 500000 ? 0 : 50000;

  let discountAmount = 0;
  let finalShippingFee = rawShippingFee;

  if (appliedVoucher) {
    if (appliedVoucher.type === 'shipping') {
      discountAmount = rawShippingFee;
      finalShippingFee = 0;
    } else if (appliedVoucher.type === 'percent') {
      discountAmount = Math.min(
        Math.round(totalPrice * (appliedVoucher.value / 100)),
        appliedVoucher.max || Infinity
      );
    } else if (appliedVoucher.type === 'fixed') {
      discountAmount = Math.min(appliedVoucher.value, totalPrice);
    }
  }

  const finalTotal = Math.max(
    0,
    totalPrice + finalShippingFee - (appliedVoucher?.type === 'shipping' ? 0 : discountAmount)
  );

  // Thông tin chuyển khoản VietQR & MoMo
  const transferContent = `PETCARE ${customerInfo.phone ? customerInfo.phone.replace(/\s+/g, '') : 'JOY88'}`;
  const vietQrUrl = `https://img.vietqr.io/image/MB-0988666888-compact2.png?amount=${finalTotal}&addInfo=${encodeURIComponent(
    transferContent
  )}&accountName=PETCARE%20JOY%20VIETNAM`;
  const momoQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=2|99|0988666888|PETCARE%20JOY||0|0|${finalTotal}|${encodeURIComponent(
    transferContent
  )}|transfer_myqr`;

  const paymentOptions = [
    {
      id: 'cod',
      icon: '💵',
      title: 'Thanh toán khi nhận hàng (COD)',
      description: 'Kiểm tra sức khỏe bé cún/mèo cùng bác sĩ thú y trước khi thanh toán tiền mặt.',
    },
    {
      id: 'qr',
      icon: '🏦',
      title: 'Chuyển khoản QR Ngân hàng (VietQR)',
      description: 'Quét mã VietQR qua app ngân hàng, hệ thống tự động xác nhận sau 10 giây.',
    },
    {
      id: 'momo',
      icon: '👛',
      title: 'Ví Điện Tử MoMo',
      description: 'Thanh toán siêu tốc & an toàn với ví điện tử MoMo trên điện thoại.',
    },
    {
      id: 'card',
      icon: '💳',
      title: 'Thẻ Quốc Tế Visa / MasterCard / JCB',
      description: 'Hỗ trợ thẻ tín dụng & ghi nợ quốc tế bảo mật chuẩn PCI-DSS & 3D Secure.',
    },
  ];

  const handleApplyVoucher = (codeToApply) => {
    const code = (codeToApply || voucherInput).trim().toUpperCase();
    if (!code) {
      setVoucherMessage({ type: 'error', text: 'Vui lòng nhập mã giảm giá!' });
      return;
    }

    const found = AVAILABLE_VOUCHERS.find((v) => v.code === code);
    if (found) {
      setAppliedVoucher(found);
      setVoucherInput(code);
      setVoucherMessage({ type: 'success', text: `Đã áp dụng mã "${code}": ${found.desc}` });
    } else {
      setVoucherMessage({ type: 'error', text: `Mã giảm giá "${code}" không tồn tại hoặc đã hết hạn!` });
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherMessage(null);
  };

  const handleCopyText = (text, fieldKey) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
    }
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleCardNumberChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardInfo((prev) => ({ ...prev, number: formatted }));
  };

  const handleCardExpiryChange = (e) => {
    let raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      raw = raw.slice(0, 2) + '/' + raw.slice(2);
    }
    setCardInfo((prev) => ({ ...prev, expiry: raw }));
  };

  // Xác nhận đặt hàng (Ép buộc đăng nhập & kết nối StoreContext)
  const handlePlaceOrder = () => {
    if (!currentUser) {
      if (onRequireLogin) {
        onRequireLogin();
      } else {
        alert('Vui lòng đăng nhập tài khoản trước khi đặt hàng!');
      }
      return;
    }

    if (cartItems.length === 0) {
      alert('Giỏ hàng trống! Vui lòng chọn sản phẩm trước khi thanh toán.');
      return;
    }

    if (selectedMethod === 'card') {
      if (!cardInfo.number || cardInfo.number.replace(/\s/g, '').length < 16) {
        alert('Vui lòng nhập đủ 16 số trên thẻ quốc tế!');
        return;
      }
      if (!cardInfo.expiry || cardInfo.expiry.length < 5) {
        alert('Vui lòng nhập ngày hết hạn thẻ (MM/YY)!');
        return;
      }
      if (!cardInfo.cvv || cardInfo.cvv.length < 3) {
        alert('Vui lòng nhập mã bảo mật CVV (3 chữ số)!');
        return;
      }
    }

    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      const selectedOption = paymentOptions.find((o) => o.id === selectedMethod);

      if (onConfirmOrder) {
        onConfirmOrder({
          customerInfo,
          paymentMethod: selectedOption?.title || 'Thanh toán khi nhận hàng (COD)',
          shippingFee: finalShippingFee,
          discountAmount,
          voucherCode: appliedVoucher ? appliedVoucher.code : null,
        });
      }
    }, 800);
  };

  return (
    <div className="payment-methods-card">
      <style>{`
        .payment-methods-card {
          background: #ffffff;
          border-radius: 24px;
          padding: 30px;
          border: 1px solid #f1f5f9;
          box-shadow: 0 4px 20px rgba(0,0,0,0.04);
        }
        .pm-method-item {
          border-radius: 16px;
          transition: all 0.2s ease;
        }
        .pm-method-item:hover {
          border-color: #fdba74 !important;
        }
        .pm-copy-btn {
          background: #fff7ed;
          color: #ff6b35;
          border: 1px solid #fed7aa;
          border-radius: 8px;
          padding: 3px 10px;
          font-size: 0.75rem;
          font-weight: 700;
          cursor: pointer;
        }
        .pm-spinner {
          width: 16px;
          height: 16px;
          border: 2.5px solid rgba(255,255,255,0.35);
          border-top-color: #ffffff;
          border-radius: 50%;
          animation: pmSpin 0.8s linear infinite;
          display: inline-block;
        }
        @keyframes pmSpin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      <h3 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#1e293b', marginBottom: '8px' }}>
        💳 2. Phương Thức Thanh Toán & Ưu Đãi
      </h3>
      <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '22px' }}>
        Vui lòng chọn hình thức thanh toán an toàn phù hợp nhất với bạn.
      </p>

      {/* Khối nhập Voucher */}
      <div
        style={{
          background: '#fffaf5',
          border: '1.5px dashed #fed7aa',
          borderRadius: '16px',
          padding: '16px',
          marginBottom: '22px',
        }}
      >
        <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#9a3412', marginBottom: '10px' }}>
          🎟️ Mã Giảm Giá / Voucher PetCare Joy
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Nhập mã (VD: PETJOY10, FREESHIP, CHAOBANMOI)"
            value={voucherInput}
            onChange={(e) => setVoucherInput(e.target.value)}
            style={{ flex: 1, minWidth: '180px', padding: '8px 12px' }}
          />
          {appliedVoucher ? (
            <button
              type="button"
              onClick={handleRemoveVoucher}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                background: '#fee2e2',
                color: '#dc2626',
                fontWeight: '700',
                fontSize: '0.84rem',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              ✕ Bỏ mã
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleApplyVoucher()}
              className="btn-primary-cta"
              style={{ padding: '8px 16px', fontSize: '0.84rem', borderRadius: '10px' }}
            >
              Áp dụng
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {AVAILABLE_VOUCHERS.map((v) => (
            <button
              key={v.code}
              type="button"
              onClick={() => handleApplyVoucher(v.code)}
              style={{
                background: appliedVoucher?.code === v.code ? '#ff6b35' : '#ffffff',
                color: appliedVoucher?.code === v.code ? '#ffffff' : '#ea580c',
                border: '1px solid #fed7aa',
                borderRadius: '8px',
                padding: '4px 10px',
                fontSize: '0.75rem',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              {v.code} ({v.label})
            </button>
          ))}
        </div>

        {voucherMessage && (
          <div
            style={{
              marginTop: '10px',
              fontSize: '0.8rem',
              fontWeight: '600',
              color: voucherMessage.type === 'success' ? '#16a34a' : '#dc2626',
            }}
          >
            {voucherMessage.type === 'success' ? '✓ ' : '⚠️ '}
            {voucherMessage.text}
          </div>
        )}
      </div>

      {/* Danh sách phương thức thanh toán */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
        {paymentOptions.map((opt) => {
          const isSelected = selectedMethod === opt.id;
          return (
            <div
              key={opt.id}
              className="pm-method-item"
              onClick={() => setSelectedMethod(opt.id)}
              style={{
                padding: '16px 18px',
                border: `2px solid ${isSelected ? '#ff6b35' : '#e2e8f0'}`,
                background: isSelected ? '#fff9f6' : '#ffffff',
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <input
                  type="radio"
                  name="payment"
                  checked={isSelected}
                  onChange={() => setSelectedMethod(opt.id)}
                  style={{ accentColor: '#ff6b35', transform: 'scale(1.15)' }}
                />
                <span style={{ fontSize: '1.5rem' }}>{opt.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '0.96rem' }}>{opt.title}</div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b' }}>{opt.description}</div>
                </div>
              </div>

              {/* Chi tiết VietQR */}
              {isSelected && opt.id === 'qr' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    marginTop: '14px',
                    paddingTop: '14px',
                    borderTop: '1px dashed #fed7aa',
                    display: 'flex',
                    gap: '18px',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                  }}
                >
                  <img
                    src={vietQrUrl}
                    alt="Mã VietQR PetCare Joy"
                    style={{ width: '150px', height: '150px', borderRadius: '12px', border: '1px solid #fed7aa', background: '#fff' }}
                  />
                  <div style={{ flex: 1, minWidth: '200px', fontSize: '0.84rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div>
                      Ngân hàng: <strong>MB Bank (Quân Đội)</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>Số TK: <strong>0988666888</strong></span>
                      <button type="button" className="pm-copy-btn" onClick={() => handleCopyText('0988666888', 'stk')}>
                        {copiedField === 'stk' ? 'Đã chép ✓' : 'Sao chép'}
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>Nội dung: <strong>{transferContent}</strong></span>
                      <button type="button" className="pm-copy-btn" onClick={() => handleCopyText(transferContent, 'content')}>
                        {copiedField === 'content' ? 'Đã chép ✓' : 'Sao chép'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Chi tiết MoMo */}
              {isSelected && opt.id === 'momo' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    marginTop: '14px',
                    paddingTop: '14px',
                    borderTop: '1px dashed #fed7aa',
                    display: 'flex',
                    gap: '18px',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                  }}
                >
                  <img
                    src={momoQrUrl}
                    alt="Mã QR MoMo"
                    style={{ width: '140px', height: '140px', borderRadius: '12px', border: '1px solid #f5d0fe', background: '#fff' }}
                  />
                  <div style={{ flex: 1, minWidth: '200px', fontSize: '0.84rem', color: '#475569' }}>
                    <div>Ví MoMo: <strong>0988 666 888 (PETCARE JOY)</strong></div>
                    <div style={{ marginTop: '6px' }}>Nội dung chuyển: <strong>{transferContent}</strong></div>
                  </div>
                </div>
              )}

              {/* Form Thẻ Quốc Tế */}
              {isSelected && opt.id === 'card' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    marginTop: '14px',
                    paddingTop: '14px',
                    borderTop: '1px dashed #fed7aa',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px',
                  }}
                >
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Số thẻ (16 chữ số)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="4111 2222 3333 4444"
                      value={cardInfo.number}
                      onChange={handleCardNumberChange}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Tên chủ thẻ (In hoa không dấu)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="NGUYEN VAN A"
                      value={cardInfo.name}
                      onChange={(e) => setCardInfo((prev) => ({ ...prev, name: e.target.value.toUpperCase() }))}
                    />
                  </div>
                  <div>
                    <label className="form-label">Hết hạn (MM/YY)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="12/28"
                      value={cardInfo.expiry}
                      onChange={handleCardExpiryChange}
                    />
                  </div>
                  <div>
                    <label className="form-label">CVV</label>
                    <input
                      type="password"
                      maxLength={4}
                      className="form-input"
                      placeholder="123"
                      value={cardInfo.cvv}
                      onChange={(e) => setCardInfo((prev) => ({ ...prev, cvv: e.target.value.replace(/\D/g, '') }))}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Tóm tắt thanh toán */}
      <div
        style={{
          background: '#f8fafc',
          padding: '20px',
          borderRadius: '16px',
          border: '1px solid #f1f5f9',
          marginBottom: '26px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.92rem' }}>
          <span style={{ color: '#64748b' }}>Tổng giá trị thú cưng & phụ kiện ({cartItems.length} món):</span>
          <strong>{formatCurrency(totalPrice)}</strong>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.92rem' }}>
          <span style={{ color: '#64748b' }}>Phí vận chuyển giao tận nhà:</span>
          <strong style={{ color: finalShippingFee === 0 ? '#10b981' : '#1e293b' }}>
            {finalShippingFee === 0 ? 'MIỄN PHÍ' : formatCurrency(finalShippingFee)}
          </strong>
        </div>

        {appliedVoucher && discountAmount > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '8px',
              fontSize: '0.92rem',
              color: '#16a34a',
            }}
          >
            <span style={{ fontWeight: '600' }}>Giảm giá Voucher ({appliedVoucher.code}):</span>
            <strong>- {formatCurrency(discountAmount)}</strong>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            paddingTop: '12px',
            borderTop: '1px dashed #cbd5e1',
            marginTop: '4px',
          }}
        >
          <div>
            <span style={{ fontSize: '1.05rem', fontWeight: '800', color: '#1e293b' }}>Tổng tiền thanh toán:</span>
            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>Đã bao gồm thuế VAT & bảo hiểm thú cưng</div>
          </div>
          <span style={{ fontSize: '1.4rem', fontWeight: '900', color: '#ff6b35' }}>
            {formatCurrency(finalTotal)}
          </span>
        </div>
      </div>

      {/* Nhóm nút điều hướng & xác nhận */}
      <div className="pm-actions-row" style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
        {onBackToForm && (
          <button
            type="button"
            className="btn-secondary-cta"
            onClick={onBackToForm}
            disabled={isProcessing}
            style={{
              flex: '0 0 auto',
              padding: '14px 22px',
              borderRadius: '14px',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              opacity: isProcessing ? 0.6 : 1,
            }}
          >
            ← Quay lại
          </button>
        )}

        <button
          type="button"
          className="submit-btn-full"
          onClick={handlePlaceOrder}
          disabled={isProcessing}
          style={{
            flex: 1,
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            cursor: isProcessing ? 'wait' : 'pointer',
            opacity: isProcessing ? 0.9 : 1,
            background: isProcessing
              ? '#94a3b8'
              : 'linear-gradient(135deg, #ff6b35 0%, #ff8c42 100%)',
          }}
        >
          {isProcessing ? (
            <>
              <span className="pm-spinner"></span>
              <span>Đang xác nhận đơn hàng...</span>
            </>
          ) : (
            <span>🐾 Hoàn Tất & Xác Nhận Đơn Hàng</span>
          )}
        </button>
      </div>
    </div>
  );
}
