// src/pages/OrderTracking/TrackingTimeline.jsx
import React from 'react';

const STEPS = [
  { key: 'pending', label: 'Chờ xác nhận', icon: '📝', desc: 'Cửa hàng đang kiểm tra đơn' },
  { key: 'confirmed', label: 'Đã xác nhận', icon: '📦', desc: 'Đang chuẩn bị bé & phụ kiện' },
  { key: 'shipping', label: 'Đang giao hàng', icon: '🚚', desc: 'Shipper đang trên đường giao' },
  { key: 'completed', label: 'Hoàn thành', icon: '🐾', desc: 'Giao thành công & ghi nhận doanh số' },
];

export default function TrackingTimeline({ status = 'pending', updatedAt }) {
  if (status === 'cancelled') {
    return (
      <div className="p-4 my-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3 text-red-700">
        <span className="text-2xl">❌</span>
        <div>
          <p className="font-extrabold text-sm">Đơn hàng đã bị hủy</p>
          <p className="text-xs text-red-600 mt-0.5">
            Số lượng thú cưng/sản phẩm trong đơn đã được tự động hoàn trả vào kho của Admin.
          </p>
        </div>
      </div>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === status);
  const activeIdx = currentIdx === -1 ? 0 : currentIdx;

  return (
    <div className="py-6 px-2">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
        {STEPS.map((step, index) => {
          const isPassed = index <= activeIdx;
          const isCurrent = index === activeIdx;

          return (
            <div
              key={step.key}
              className={`relative p-4 rounded-2xl border transition-all ${
                isCurrent
                  ? 'bg-emerald-50/80 border-emerald-400 shadow-sm'
                  : isPassed
                  ? 'bg-lime-50/50 border-lime-200'
                  : 'bg-slate-50 border-slate-200/80 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2.5 mb-1.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold ${
                    isPassed
                      ? 'bg-lime-500 text-white shadow-sm'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isPassed ? '✓' : step.icon}
                </div>
                <span
                  className={`font-extrabold text-sm ${
                    isPassed ? 'text-slate-800' : 'text-slate-500'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{step.desc}</p>
              {isCurrent && updatedAt && (
                <div className="mt-2 inline-block text-[11px] font-semibold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full">
                  Cập nhật: {new Date(updatedAt).toLocaleString('vi-VN')}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
