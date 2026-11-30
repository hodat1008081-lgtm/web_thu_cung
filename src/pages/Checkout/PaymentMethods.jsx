// src/pages/Checkout/PaymentMethods.jsx
// Nhiệm vụ: Hiển - Tích hợp các cổng thanh toán, QR động tự động điền số tiền & xác nhận đặt hàng
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { formatCurrency } from '../../data/products';
import { buildDynamicVietQr } from '../../utils/vietqr';

// ========================================================
// CẤU HÌNH THANH TOÁN ĐIỆN TỬ (VIETQR ĐỘNG TỰ ĐIỀN SỐ TIỀN)
// Có thể thay `baseQrPayload` hoặc `bankBin` + `accountNo` để đổi tài khoản nhận tiền.
// `qrImage` dùng làm ảnh dự phòng nếu trình duyệt không tạo được QR động.
// ========================================================
const ELECTRONIC_PAYMENT_CONFIG = {
  qr: {
    accountName: 'LE MINH HIEN',
    bankName: 'Techcombank',
    bankBin: '970407',
    accountNo: '19077033933014',
    baseQrPayload:
      '00020101021138580010A000000727012800069704070114190770339330140208QRIBFTTA5204601153037045802VN5903TCB6005Hanoi63048491',
    qrImage: '/image/qr-ngan-hang.png',
    panelBg: '#f8fafc',
    panelBorder: '1px solid #e2e8f0',
    imageBorder: '1px solid #cbd5e1',
    accentColor: '#1e293b',
  },
  momo: {
    accountName: 'LE MINH HIEN',
    bankName: 'Ví MoMo (VietQR)',
    bankBin: '971025',
    accountNo: 'MOMOW2W3842607',
    baseQrPayload:
      '00020101021138630010A000000727013300069710250119PSP26311184000001190208QRIBFTTA53037045802VN62440514MOMOW2W38426070622Bh9XJlgON2YP2RZyRTqbTQ6304DBE2',
    qrImage: '/image/qr-momo.png',
    panelBg: '#fff5f7',
    panelBorder: '1px solid #fbcfe8',
    imageBorder: '2px solid #d82d8b',
    accentColor: '#a50064',
  },
};

const AVAILABLE_VOUCHERS = [
  {
    code: 'PETJOY10',
    label: 'Giảm 10%',
    desc: 'Giảm 10% giá trị đơn hàng (Tối đa 250.000đ)',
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
    desc: 'Giảm ngay 50.000đ cho ba mẹ đón bé đầu tiên',
    type: 'fixed',
    value: 50000,
  },
];

export default function PaymentMethods({
  cartItems = [],
  customerInfo = {},
  currentUser = null,
  onConfirmOrder,
  onBackToForm,
}) {
  const [selectedMethod, setSelectedMethod] = useState('cod');
  const [isProcessing, setIsProcessing] = useState(false);
  const [qrLoadErrors, setQrLoadErrors] = useState({});
  const [dynamicQrUrls, setDynamicQrUrls] = useState({});
  const [copiedField, setCopiedField] = useState(null);
  const [hasConfirmedTransfer, setHasConfirmedTransfer] = useState(false);

  // Mã đơn dự kiến cố định trong phiên thanh toán để gắn vào nội dung QR
  const [orderDraftCode] = useState(
    () => `PET-${Date.now().toString().slice(-6)}`
  );

  // Quản lý voucher / mã giảm giá
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherMessage, setVoucherMessage] = useState(null);

  // Tính toán chi phí
  const totalItemsCount = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const totalPrice = cartItems.reduce((acc, item) => acc + item.price * (item.quantity || 1), 0);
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

  const transferNote = `PETCARE ${orderDraftCode}`;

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
      title: 'Chuyển khoản QR Ngân hàng',
      description: 'Quét mã VietQR — Tự động điền chính xác số tiền & nội dung đơn hàng.',
    },
    {
      id: 'momo',
      icon: '👛',
      title: 'Ví Điện Tử MoMo',
      description: 'Quét mã QR MoMo (VietQR) — Tự động điền chính xác số tiền thanh toán.',
    },
  ];

  // Tạo lại mã QR động mỗi khi số tiền thanh toán hoặc phương thức thay đổi
  useEffect(() => {
    let isCancelled = false;

    const generateAllQr = async () => {
      const entries = Object.entries(ELECTRONIC_PAYMENT_CONFIG);
      const nextUrls = {};

      for (const [methodId, cfg] of entries) {
        const payload = buildDynamicVietQr({
          basePayload: cfg.baseQrPayload,
          bankBin: cfg.bankBin,
          accountNo: cfg.accountNo,
          amount: finalTotal,
          description: transferNote,
        });

        if (!payload) continue;

        try {
          const dataUrl = await QRCode.toDataURL(payload, {
            width: 240,
            margin: 1,
            errorCorrectionLevel: 'M',
            color: {
              dark: '#0f172a',
              light: '#ffffff',
            },
          });
          nextUrls[methodId] = dataUrl;
        } catch (err) {
          console.error(`Lỗi tạo QR động cho ${methodId}:`, err);
        }
      }

      if (!isCancelled) {
        setDynamicQrUrls(nextUrls);
        setQrLoadErrors({});
      }
    };

    generateAllQr();
    return () => {
      isCancelled = true;
    };
  }, [finalTotal, transferNote]);

  const handleCopyText = async (fieldKey, text) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(String(text));
        setCopiedField(fieldKey);
        setTimeout(() => setCopiedField(null), 1800);
      }
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  // Xử lý áp dụng mã giảm giá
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

  // Xác nhận đặt hàng với loading 1.5s
  const handlePlaceOrder = () => {
    if (cartItems.length === 0) {
      alert('Giỏ hàng trống! Vui lòng chọn sản phẩm trước khi thanh toán.');
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      const selectedOption = paymentOptions.find((o) => o.id === selectedMethod);
      const isElectronic = selectedMethod === 'qr' || selectedMethod === 'momo';
      const paymentStatus = !isElectronic
        ? 'pending_cod'
        : hasConfirmedTransfer
        ? 'paid_pending_verify'
        : 'awaiting_payment';

      const orderData = {
        id: orderDraftCode,
        orderId: orderDraftCode,
        userId: currentUser?.id || null,
        customerEmail: currentUser?.email || customerInfo.email || '',
        createdAt: `${new Date().toLocaleTimeString('vi-VN')} ${new Date().toLocaleDateString('vi-VN')}`,
        customerName: customerInfo.fullName || currentUser?.name || 'Khách hàng PetCare',
        phone: customerInfo.phone || currentUser?.phone || '0988 xxx xxx',
        deliveryAddress: customerInfo.address
          ? `${customerInfo.address}${customerInfo.city ? `, ${customerInfo.city}` : ''}`
          : 'Địa chỉ nhận hàng',
        note: customerInfo.note || '',
        customer: customerInfo,
        items: cartItems,
        petName: cartItems.map((item) => item.name).join(', '),
        subtotal: totalPrice,
        shippingFee: finalShippingFee,
        discountAmount,
        voucherCode: appliedVoucher ? appliedVoucher.code : null,
        totalAmount: finalTotal,
        totalPrice: finalTotal,
        paymentMethod: selectedOption?.title || 'Thanh toán khi nhận hàng (COD)',
        paymentMethodId: selectedMethod,
        paymentStatus,
        paymentRef: isElectronic ? transferNote : null,
        status: 'pending',
      };

      if (onConfirmOrder) {
        onConfirmOrder(orderData);
      }
    }, 1500);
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
          font-family: inherit;
        }

        .pm-method-item {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          padding: 16px 20px;
          border-radius: 16px;
          border: 2px solid #e2e8f0;
          background: #ffffff;
          cursor: pointer;
          transition: all 0.25s ease;
          user-select: none;
        }

        .pm-method-item:hover {
          border-color: #cbd5e1;
          transform: translateY(-1px);
        }

        .pm-method-item.selected {
          border-color: #ff6b35;
          background: #fff9f6;
          box-shadow: 0 4px 14px rgba(255, 107, 53, 0.08);
        }

        .pm-detail-panel {
          margin-top: 14px;
          padding: 18px 20px;
          border-radius: 14px;
          animation: pmFadeIn 0.3s ease;
        }

        @keyframes pmFadeIn {
          from { opacity: 0; transform: translateY(-6px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .pm-voucher-tag {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #fff1eb;
          color: #ff6b35;
          border: 1px dashed #ffbca1;
          padding: 4px 10px;
          border-radius: 8px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }

        .pm-voucher-tag:hover {
          background: #ff6b35;
          color: #ffffff;
          border-color: #ff6b35;
        }

        .pm-copy-btn {
          background: #ffffff;
          border: 1px solid #cbd5e1;
          color: #334155;
          border-radius: 6px;
          padding: 2px 8px;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s;
        }

        .pm-copy-btn:hover {
          border-color: #ff6b35;
          color: #ff6b35;
        }

        .pm-spinner {
          display: inline-block;
          width: 20px;
          height: 20px;
          border: 3px solid rgba(255, 255, 255, 0.35);
          border-radius: 50%;
          border-top-color: #ffffff;
          animation: pmSpin 0.8s linear infinite;
        }

        @keyframes pmSpin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 640px) {
          .payment-methods-card {
            padding: 20px 16px;
            border-radius: 18px;
          }

          .pm-actions-row {
            flex-direction: column-reverse;
          }

          .pm-actions-row button {
            width: 100% !important;
          }

          .pm-qr-flex {
            flex-direction: column;
            text-align: center;
          }

          .pm-qr-img {
            margin: 0 auto;
          }
        }
      `}</style>

      {/* Tiêu đề & Giới thiệu */}
      <h3 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#1e293b', marginBottom: '8px' }}>
        💳 2. Phương Thức Thanh Toán
      </h3>
      <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '24px' }}>
        Vui lòng chọn hình thức thanh toán an toàn, bảo mật & phù hợp nhất với bạn.
      </p>

      {/* Danh sách các phương thức thanh toán */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '26px' }}>
        {paymentOptions.map((opt) => {
          const isSelected = selectedMethod === opt.id;
          return (
            <div
              key={opt.id}
              className={`pm-method-item ${isSelected ? 'selected' : ''}`}
              onClick={() => {
                setSelectedMethod(opt.id);
                setHasConfirmedTransfer(false);
              }}
            >
              <input
                type="radio"
                name="payment"
                checked={isSelected}
                onChange={() => {
                  setSelectedMethod(opt.id);
                  setHasConfirmedTransfer(false);
                }}
                style={{ accentColor: '#ff6b35', transform: 'scale(1.2)', marginTop: '4px' }}
              />
              <span style={{ fontSize: '1.6rem', lineHeight: '1' }}>{opt.icon}</span>

              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '700', color: '#1e293b', fontSize: '0.98rem' }}>{opt.title}</div>
                <div style={{ fontSize: '0.83rem', color: '#64748b', marginTop: '2px' }}>{opt.description}</div>

                {/* ========================================================
                    CHI TIẾT: COD
                   ======================================================== */}
                {isSelected && opt.id === 'cod' && (
                  <div
                    className="pm-detail-panel"
                    style={{
                      background: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      color: '#166534',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '700', marginBottom: '6px' }}>
                      <span>🩺</span> Quy trình nhận bé an tâm tại PetCare Joy:
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.85rem', lineHeight: '1.6' }}>
                      <li>Bác sĩ thú y đi kèm xe chuyên dụng giao bé đến tận nhà bạn.</li>
                      <li>Khách hàng được đo nhiệt độ, kiểm tra mắt, mũi, tai, răng và đối chiếu sổ tiêm chủng trước.</li>
                      <li>Ký cam kết bảo hành sức khỏe 30 ngày rồi mới thanh toán tiền mặt cho nhân viên.</li>
                    </ul>
                  </div>
                )}

                {/* ========================================================
                    CHI TIẾT: THANH TOÁN ĐIỆN TỬ (QR ĐỘNG TỰ ĐIỀN SỐ TIỀN)
                   ======================================================== */}
                {isSelected && ELECTRONIC_PAYMENT_CONFIG[opt.id] && (() => {
                  const electronicConfig = ELECTRONIC_PAYMENT_CONFIG[opt.id];
                  const dynamicQrUrl = dynamicQrUrls[opt.id];
                  const activeQrSrc = dynamicQrUrl || electronicConfig.qrImage;
                  const hasQrImage = Boolean(activeQrSrc) && !qrLoadErrors[opt.id];

                  return (
                    <div
                      className="pm-detail-panel"
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        background: electronicConfig.panelBg,
                        border: electronicConfig.panelBorder,
                      }}
                    >
                      <div className="pm-qr-flex" style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                        <div className="pm-qr-img" style={{ flexShrink: 0, textAlign: 'center' }}>
                          {hasQrImage ? (
                            <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                              <img
                                src={activeQrSrc}
                                alt={`Mã QR ${opt.title}`}
                                onError={() => setQrLoadErrors((prev) => ({ ...prev, [opt.id]: true }))}
                                style={{
                                  width: '190px',
                                  height: '190px',
                                  borderRadius: '14px',
                                  border: electronicConfig.imageBorder,
                                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                                  background: '#ffffff',
                                  objectFit: 'contain',
                                  padding: '6px',
                                }}
                              />
                              <span
                                style={{
                                  fontSize: '0.74rem',
                                  fontWeight: '700',
                                  color: dynamicQrUrl ? '#15803d' : '#64748b',
                                  background: dynamicQrUrl ? '#dcfce7' : '#e2e8f0',
                                  padding: '3px 10px',
                                  borderRadius: '999px',
                                }}
                              >
                                {dynamicQrUrl
                                  ? '✓ QR tự động điền số tiền'
                                  : 'Mã QR tĩnh dự phòng'}
                              </span>
                            </div>
                          ) : (
                            <div
                              style={{
                                width: '190px',
                                height: '190px',
                                borderRadius: '14px',
                                border: '2px dashed #94a3b8',
                                background: '#ffffff',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: '12px',
                                fontSize: '0.78rem',
                                color: '#64748b',
                                lineHeight: '1.4',
                              }}
                            >
                              <span style={{ fontSize: '1.5rem', marginBottom: '6px' }}>🖼️</span>
                              <span>Không tải được ảnh QR</span>
                            </div>
                          )}
                        </div>

                        <div style={{ flex: 1, fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left' }}>
                          <div>
                            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                              Ngân hàng / Ví nhận:
                            </div>
                            <div style={{ fontWeight: '700', color: '#1e293b' }}>
                              {electronicConfig.bankName}
                            </div>
                          </div>

                          <div>
                            <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                              Tên chủ tài khoản:
                            </div>
                            <div
                              style={{
                                fontWeight: '800',
                                fontSize: '1.05rem',
                                textTransform: 'uppercase',
                                color: electronicConfig.accentColor,
                                letterSpacing: '0.4px',
                              }}
                            >
                              {electronicConfig.accountName}
                            </div>
                          </div>

                          {electronicConfig.accountNo && (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                              <div>
                                <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Số tài khoản / Mã ví:</div>
                                <strong style={{ color: '#0f172a', fontFamily: 'monospace', fontSize: '0.95rem' }}>
                                  {electronicConfig.accountNo}
                                </strong>
                              </div>
                              <button
                                type="button"
                                className="pm-copy-btn"
                                onClick={() => handleCopyText(`${opt.id}-acc`, electronicConfig.accountNo)}
                              >
                                {copiedField === `${opt.id}-acc` ? '✓ Đã chép' : 'Sao chép'}
                              </button>
                            </div>
                          )}

                          <div
                            style={{
                              background: '#ffffff',
                              border: '1px solid #e2e8f0',
                              borderRadius: '10px',
                              padding: '10px 12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Số tiền tự động điền:</span>
                              <strong style={{ color: '#ff6b35', fontSize: '1.05rem' }}>
                                {formatCurrency(finalTotal)}
                              </strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                Nội dung CK: <strong style={{ color: '#0f172a' }}>{transferNote}</strong>
                              </span>
                              <button
                                type="button"
                                className="pm-copy-btn"
                                onClick={() => handleCopyText(`${opt.id}-note`, transferNote)}
                              >
                                {copiedField === `${opt.id}-note` ? '✓ Đã chép' : 'Sao chép'}
                              </button>
                            </div>
                          </div>

                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '0.82rem',
                              fontWeight: '600',
                              color: '#1e293b',
                              cursor: 'pointer',
                              marginTop: '2px',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={hasConfirmedTransfer}
                              onChange={(e) => setHasConfirmedTransfer(e.target.checked)}
                              style={{ accentColor: '#16a34a', width: '16px', height: '16px' }}
                            />
                            <span>Tôi đã quét mã QR & hoàn tất chuyển khoản {formatCurrency(finalTotal)}</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          );
        })}
      </div>

      {/* ========================================================
          KHUNG NHẬP MÃ GIẢM GIÁ / VOUCHER
         ======================================================== */}
      <div
        style={{
          background: '#f8fafc',
          padding: '18px 20px',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <span style={{ fontWeight: '700', color: '#1e293b', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>🎟️</span> Mã giảm giá & Ưu đãi PetCare Joy
          </span>
          {appliedVoucher && (
            <button
              type="button"
              onClick={handleRemoveVoucher}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ef4444',
                fontSize: '0.8rem',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              ✕ Hủy áp dụng
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <input
            type="text"
            placeholder="Nhập mã: PETJOY10, FREESHIP, CHAOBANMOI"
            value={voucherInput}
            onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !appliedVoucher) {
                e.preventDefault();
                handleApplyVoucher();
              }
            }}
            disabled={!!appliedVoucher}
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: '10px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.9rem',
              fontWeight: '600',
              textTransform: 'uppercase',
              outline: 'none',
              background: appliedVoucher ? '#f1f5f9' : '#ffffff',
            }}
          />
          <button
            type="button"
            onClick={() => handleApplyVoucher()}
            disabled={!!appliedVoucher}
            style={{
              padding: '10px 18px',
              background: appliedVoucher ? '#94a3b8' : '#ff6b35',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: '700',
              fontSize: '0.9rem',
              cursor: appliedVoucher ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
            }}
          >
            {appliedVoucher ? 'Đã áp dụng' : 'Áp Dụng'}
          </button>
        </div>

        {voucherMessage && (
          <div
            style={{
              marginTop: '8px',
              fontSize: '0.82rem',
              fontWeight: '600',
              color: voucherMessage.type === 'success' ? '#16a34a' : '#dc2626',
            }}
          >
            {voucherMessage.type === 'success' ? '✓ ' : '✕ '} {voucherMessage.text}
          </div>
        )}

        {!appliedVoucher && (
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Gợi ý mã:</span>
            {AVAILABLE_VOUCHERS.map((v) => (
              <span
                key={v.code}
                className="pm-voucher-tag"
                onClick={() => handleApplyVoucher(v.code)}
                title={v.desc}
              >
                🏷️ {v.code} ({v.label})
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================
          TÓM TẮT THANH TOÁN
         ======================================================== */}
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
          <span style={{ color: '#64748b' }}>Tổng giá trị thú cưng & phụ kiện ({totalItemsCount} sản phẩm):</span>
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

      {/* ========================================================
          NHÓM NÚT ĐIỀU HƯỚNG & XÁC NHẬN (VỚI LOADING SPINNER)
         ======================================================== */}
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
              <span>Đang kết nối cổng thanh toán an toàn...</span>
            </>
          ) : (
            <>
              <span>🐾 Hoàn Tất & Xác Nhận Đơn Hàng</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
