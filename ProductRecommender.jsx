// src/components/ProductRecommender/ProductRecommender.jsx
import React, { useState, useEffect } from 'react';

export default function ProductRecommender({ baseItems = [], onAddToCart, onSelectProduct }) {
  const [suggestedProducts, setSuggestedProducts] = useState([]);

  const loadRecommendations = () => {
    const allProducts = JSON.parse(localStorage.getItem('products') || '[]');
    const excludedIds = new Set(baseItems.map((i) => i.productId || i.id));
    const relatedCategories = new Set(baseItems.map((i) => i.category).filter(Boolean));

    const inStock = allProducts.filter(
      (p) => (p.stock ?? 1) > 0 && !excludedIds.has(p.id)
    );

    const ranked = inStock.sort((a, b) => {
      const matchA = relatedCategories.has(a.category) ? 1 : 0;
      const matchB = relatedCategories.has(b.category) ? 1 : 0;
      if (matchB !== matchA) return matchB - matchA;
      return (b.soldCount || 0) - (a.soldCount || 0);
    });

    setSuggestedProducts(ranked.slice(0, 4));
  };

  useEffect(() => {
    loadRecommendations();
    window.addEventListener('storage', loadRecommendations);
    return () => window.removeEventListener('storage', loadRecommendations);
  }, [baseItems]);

  const handleAdd = (product) => {
    if (onAddToCart) {
      onAddToCart(product);
      return;
    }

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const idx = cart.findIndex((item) => item.id === product.id);
    if (idx !== -1) {
      if (cart[idx].quantity < (product.stock ?? 99)) {
        cart[idx].quantity += 1;
      } else {
        alert('Đã đạt giới hạn tồn kho của sản phẩm này!');
        return;
      }
    } else {
      cart.push({ ...product, quantity: 1 });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('storage'));
    alert(`Đã thêm "${product.name}" vào giỏ hàng!`);
  };

  if (suggestedProducts.length === 0) return null;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 md:p-8">
      <div className="flex items-center justify-between mb-5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-orange-500">
            Gợi ý dành riêng cho bé
          </span>
          <h3 className="text-lg font-extrabold text-slate-800">
            Có Thể Bạn Cũng Thích 🐾
          </h3>
        </div>
        <span className="text-xs text-slate-400">Đồng bộ tồn kho thực tế</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {suggestedProducts.map((item) => (
          <div
            key={item.id}
            className="group rounded-2xl border border-slate-200/80 bg-slate-50/40 hover:bg-white hover:shadow-md transition-all p-3 flex flex-col justify-between"
          >
            <div
              onClick={() => onSelectProduct && onSelectProduct(item)}
              className={onSelectProduct ? 'cursor-pointer' : ''}
            >
              <div className="w-full h-32 rounded-xl overflow-hidden bg-amber-50 mb-2.5 flex items-center justify-center">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <span className="text-3xl">🐶</span>
                )}
              </div>
              <h4 className="font-bold text-xs sm:text-sm text-slate-800 line-clamp-1">
                {item.name}
              </h4>
              <div className="flex items-center justify-between mt-1">
                <span className="text-emerald-600 font-extrabold text-xs sm:text-sm">
                  {(item.price || 0).toLocaleString('vi-VN')}đ
                </span>
                {item.stock !== undefined && (
                  <span className="text-[11px] text-slate-400">Kho: {item.stock}</span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleAdd(item)}
              className="mt-3 w-full py-2 rounded-xl bg-lime-500 hover:bg-lime-600 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
            >
              + Thêm vào giỏ
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
