// src/App.jsx
// ==============================================================================
// PetCare Joy - Hệ Thống Bán & Chăm Sóc Thú Cưng Toàn Diện
// Phân chia nhiệm vụ dự án nhóm:
// - Đạt: Admin Dashboard (ManageProducts, ManageOrders) & Nuôi thú ảo (VirtualPet)
// - Vân: Tìm kiếm (SearchBar, FilterSidebar) & Nuôi thú ảo (LevelSystem)
// - Trâm: Xác thực (Login, Register), Giỏ hàng (CartItem, CartSidebar) & SizeAdvisor
// - San San: Sản phẩm (ProductList, ProductDetail) & SizeAdvisor
// - Hiển: Thanh toán (CheckoutForm, PaymentMethods) & Đề xuất (BehaviorAnalysis)
// - Vương: Tra cứu đơn hàng (TrackingTimeline) & Đề xuất (BehaviorAnalysis)
// ==============================================================================

import { useState, useMemo, useEffect } from 'react';
import './App.css';

// 1. Data dùng chung & Dữ liệu Khách / Admin
import { INITIAL_PRODUCTS } from './data/products';
import { INITIAL_USERS, INITIAL_ORDERS } from './data/mockData';

// 2. Header & Footer
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';

// 3. Phân hệ Auth (Trâm)
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import AccountModal from './pages/Auth/AccountModal';

// 4. Phân hệ Products (San San)
import ProductList from './pages/Products/ProductList';
import ProductDetail from './pages/Products/ProductDetail';

// 5. Phân hệ Search & Filter (Vân)
import FilterSidebar from './components/Search/FilterSidebar';

// 6. Phân hệ Cart (Trâm)
import CartSidebar from './components/Cart/CartSidebar';

// 7. Phân hệ Checkout (Hiển)
import CheckoutForm from './pages/Checkout/CheckoutForm';
import PaymentMethods from './pages/Checkout/PaymentMethods';

// 8. Phân hệ Order Tracking (Vương)
import TrackingTimeline from './pages/OrderTracking/TrackingTimeline';

// 9. Phân hệ Admin (Đạt)
import AdminDashboard from './pages/Admin/AdminDashboard';

// 10. Phân hệ Virtual Pet (Đạt & Vân)
import VirtualPetDashboard from './components/VirtualPet/VirtualPetDashboard';

// 11. Phân hệ Size Advisor (Trâm & San San)
import SizeCalculator from './components/SizeAdvisor/SizeCalculator';

// 12. Phân hệ Product Recommender (Hiển & Vương)
import BehaviorAnalysis from './components/ProductRecommender/BehaviorAnalysis';

export default function App() {
  // Điều hướng chính: 'home' | 'product-detail' | 'checkout' | 'tracking' | 'admin' | 'virtual-pet' | 'size-advisor' | 'recommender'
  const [currentTab, setCurrentTab] = useState('home');

  // Danh sách sản phẩm quản lý trong state (đồng bộ localStorage & tồn kho giữa Store và Admin)
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem('petcare_products');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((p) => {
            const fallback = INITIAL_PRODUCTS.find((ip) => ip.id === p.id);
            return {
              ...p,
              stock: p.stock !== undefined ? p.stock : (fallback?.stock ?? 10),
              sold: p.sold !== undefined ? p.sold : (fallback?.sold ?? 0),
            };
          });
        }
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_PRODUCTS;
  });
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Tìm kiếm và lọc
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(true);

  // Giỏ hàng
  const [cartItems, setCartItems] = useState([
    {
      id: 7,
      name: 'Hạt Royal Canin Cao Cấp Cho Chó Mèo Con 2kg',
      price: 420000,
      image: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?w=600&auto=format&fit=crop&q=80',
      quantity: 1,
    },
  ]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Danh sách yêu thích
  const [wishlist, setWishlist] = useState([2, 3]);

  // Thông báo toast
  const [toastMessage, setToastMessage] = useState(null);

  // =========================================================================
  // Phân hệ Quản lý Tài khoản & Phân quyền (Yêu cầu 1)
  // =========================================================================
  const [users, setUsers] = useState(() => {
    try {
      const saved = localStorage.getItem('petcare_users');
      return saved ? JSON.parse(saved) : INITIAL_USERS;
    } catch {
      return INITIAL_USERS;
    }
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('petcare_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // =========================================================================
  // Phân hệ Quản lý Đơn hàng Dùng chung Khách & Admin (Yêu cầu 2)
  // =========================================================================
  const [orders, setOrders] = useState(() => {
    try {
      const saved = localStorage.getItem('petcare_orders');
      return saved ? JSON.parse(saved) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  // Đồng bộ localStorage
  useEffect(() => {
    try {
      localStorage.setItem('petcare_products', JSON.stringify(products));
    } catch (e) {
      console.error(e);
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem('petcare_users', JSON.stringify(users));
    } catch (e) {
      console.error(e);
    }
  }, [users]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('petcare_current_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('petcare_current_user');
      }
    } catch (e) {
      console.error(e);
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem('petcare_orders', JSON.stringify(orders));
    } catch (e) {
      console.error(e);
    }
  }, [orders]);

  // Yêu cầu 1: Nếu user thường cố tình vào tab admin, tự động điều hướng về trang chủ
  useEffect(() => {
    if (currentTab === 'admin' && currentUser?.role !== 'admin') {
      showToast('⛔ Bạn không có quyền truy cập Trang Quản Trị! (Chỉ dành cho Admin)');
      setCurrentTab('home');
    }
  }, [currentTab, currentUser]);

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);

  // Thông tin checkout (Hiển)
  const [checkoutStep, setCheckoutStep] = useState(1); // 1: Form, 2: Payment
  const [customerInfo, setCustomerInfo] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    deliveryTime: '',
    note: '',
    extraServices: [],
  });
  const [currentOrderTrackingId, setCurrentOrderTrackingId] = useState('PET-2026-8899');

  // State Nuôi Thú Ảo (Đạt & Vân)
  const [virtualPet, setVirtualPet] = useState({
    name: 'Bé Poodle Bon Bon',
    type: 'dog',
    level: 2,
    exp: 65,
    points: 180,
    hunger: 75,
    happiness: 90,
    cleanliness: 80,
    title: 'Cún Con Thông Minh',
  });

  // Toast helper
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Đồng bộ tồn kho & lượt bán khi đặt đơn / hủy đơn (deltaDirection = -1 khi trừ kho, +1 khi hoàn kho)
  const adjustProductsInventory = (productList, items = [], deltaDirection = -1) => {
    const qtyById = new Map();
    items.forEach((item) => {
      const qty = Number(item.quantity || 1);
      qtyById.set(item.id, (qtyById.get(item.id) || 0) + qty);
    });

    return productList.map((prod) => {
      const qty = qtyById.get(prod.id);
      if (!qty) return prod;
      const currentStock = Number(prod.stock ?? 0);
      const currentSold = Number(prod.sold ?? 0);
      if (deltaDirection < 0) {
        return {
          ...prod,
          stock: Math.max(0, currentStock - qty),
          sold: currentSold + qty,
        };
      }
      return {
        ...prod,
        stock: currentStock + qty,
        sold: Math.max(0, currentSold - qty),
      };
    });
  };

  // Thêm vào giỏ hàng (Kiểm tra tồn kho đồng bộ)
  const handleAddToCart = (product) => {
    const liveProduct = products.find((p) => p.id === product.id) || product;
    const availableStock = liveProduct.stock !== undefined ? Number(liveProduct.stock) : Infinity;

    if (availableStock <= 0) {
      showToast(`⚠️ "${product.name}" hiện đã hết hàng trong kho!`);
      return;
    }

    const existingInCart = cartItems.find((item) => item.id === product.id);
    const addQty = product.quantity || 1;
    const nextQty = (existingInCart?.quantity || 0) + addQty;
    if (nextQty > availableStock) {
      showToast(`⚠️ Kho chỉ còn ${availableStock} "${product.name}"!`);
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + addQty } : item
        );
      }
      return [...prev, { ...liveProduct, ...product, quantity: addQty }];
    });
    showToast(`🐾 Đã thêm "${product.name}" vào giỏ hàng!`);
  };

  // Cập nhật số lượng giỏ hàng
  const handleUpdateQty = (id, delta) => {
    const liveProduct = products.find((p) => p.id === id);
    const availableStock = liveProduct?.stock !== undefined ? Number(liveProduct.stock) : Infinity;

    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const nextQty = item.quantity + delta;
            if (delta > 0 && nextQty > availableStock) {
              showToast(`⚠️ Kho chỉ còn tối đa ${availableStock} sản phẩm!`);
              return item;
            }
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  // Xóa sản phẩm khỏi giỏ
  const handleRemoveCartItem = (id) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
    showToast('Đã xóa sản phẩm khỏi giỏ hàng.');
  };

  // Toggle wishlist
  const handleToggleWishlist = (productId) => {
    setWishlist((prev) => {
      if (prev.includes(productId)) {
        showToast('Đã xóa khỏi danh sách yêu thích');
        return prev.filter((id) => id !== productId);
      } else {
        showToast('❤️ Đã thêm vào danh sách yêu thích!');
        return [...prev, productId];
      }
    });
  };

  // Xem chi tiết sản phẩm
  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setCurrentTab('product-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Mua ngay từ trang chi tiết
  const handleBuyNow = (product) => {
    handleAddToCart(product);
    setCurrentTab('checkout');
    setCheckoutStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Tiến hành checkout từ Giỏ hàng
  const handleProceedCheckout = () => {
    setIsCartOpen(false);
    setCurrentTab('checkout');
    setCheckoutStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Xác nhận đặt hàng từ PaymentMethods (Đồng bộ đơn hàng + trừ tồn kho + gắn tài khoản khách hàng)
  const handleConfirmOrder = (orderData) => {
    const orderId = orderData.id || orderData.orderId || `PET-${Date.now().toString().slice(-6)}`;
    const newOrder = {
      ...orderData,
      id: orderId,
      userId: orderData.userId || currentUser?.id || null,
      customerEmail: orderData.customerEmail || currentUser?.email || '',
      status: 'pending',
    };

    setOrders((prev) => [newOrder, ...prev]);
    setProducts((prev) => adjustProductsInventory(prev, newOrder.items, -1));

    // Đồng bộ SĐT / địa chỉ mới vào hồ sơ tài khoản khách nếu đang đăng nhập
    if (currentUser) {
      const nextPhone = currentUser.phone || orderData.phone || '';
      const nextAddress = currentUser.address || orderData.customer?.address || '';
      setCurrentUser((prev) => (prev ? { ...prev, phone: nextPhone, address: nextAddress } : prev));
      setUsers((prev) =>
        prev.map((u) =>
          (currentUser.id && u.id === currentUser.id) || u.email === currentUser.email
            ? { ...u, phone: u.phone || nextPhone, address: u.address || nextAddress }
            : u
        )
      );
    }

    setCurrentOrderTrackingId(orderId);
    setCartItems([]);
    showToast(`🎉 Đặt hàng thành công! Mã đơn: ${orderId} (Trạng thái: Chờ xác nhận)`);
    setCurrentTab('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Admin cập nhật trạng thái đơn hàng (Đồng bộ hoàn kho khi hủy / trừ kho khi khôi phục & doanh số)
  const handleUpdateOrderStatus = (orderId, newStatus) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (targetOrder && targetOrder.status !== newStatus) {
      if (targetOrder.status !== 'cancelled' && newStatus === 'cancelled') {
        setProducts((prev) => adjustProductsInventory(prev, targetOrder.items, +1));
      } else if (targetOrder.status === 'cancelled' && newStatus !== 'cancelled') {
        setProducts((prev) => adjustProductsInventory(prev, targetOrder.items, -1));
      }
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: newStatus,
              paymentStatus: newStatus === 'completed' ? 'paid' : o.paymentStatus,
            }
          : o
      )
    );

    const statusLabels = {
      pending: 'Chờ xác nhận',
      shipping: 'Đang giao hàng',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    };
    showToast(`✅ Quản trị viên: Đơn ${orderId} đã chuyển sang "${statusLabels[newStatus] || newStatus}"`);
  };

  // Admin xác nhận đã nhận tiền chuyển khoản QR / MoMo
  const handleVerifyOrderPayment = (orderId) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: 'paid' } : o))
    );
    showToast(`💳 Đã xác nhận thanh toán cho đơn ${orderId}.`);
  };

  // Đăng xuất tài khoản
  const handleLogout = () => {
    setCurrentUser(null);
    showToast('👋 Đã đăng xuất tài khoản.');
    if (currentTab === 'admin') {
      setCurrentTab('home');
    }
  };

  // Xử lý tương tác thú cưng ảo (Virtual Pet)
  const handleVirtualPetAction = (action) => {
    setVirtualPet((prev) => {
      let expGain = 15;
      let newHunger = prev.hunger;
      let newHappiness = prev.happiness;
      let newCleanliness = prev.cleanliness;

      if (action === 'feed') {
        newHunger = Math.min(100, prev.hunger + 25);
        expGain = 15;
        showToast('🍖 Bé măm măm no nê! (+15 EXP)');
      } else if (action === 'play') {
        newHappiness = Math.min(100, prev.happiness + 30);
        newHunger = Math.max(0, prev.hunger - 10);
        expGain = 20;
        showToast('🎾 Bé vui vẻ chạy nhảy bắt bóng! (+20 EXP)');
      } else if (action === 'bath') {
        newCleanliness = Math.min(100, prev.cleanliness + 35);
        expGain = 10;
        showToast('🛁 Bé thơm phức hương vani! (+10 EXP)');
      }

      let newExp = prev.exp + expGain;
      let newLevel = prev.level;
      let nextThreshold = newLevel * 100;
      let newPoints = prev.points + 10;

      if (newExp >= nextThreshold) {
        newLevel += 1;
        newExp = newExp - nextThreshold;
        showToast(`🎊 CHÚC MỪNG: Bé cưng ảo đã thăng lên CẤP ĐỘ ${newLevel}!`);
      }

      return {
        ...prev,
        level: newLevel,
        exp: newExp,
        points: newPoints,
        hunger: newHunger,
        happiness: newHappiness,
        cleanliness: newCleanliness,
      };
    });
  };

  // Đổi voucher từ Virtual Pet
  const handleClaimVoucher = (amount) => {
    if (virtualPet.points < 100) {
      alert('Bạn chưa đủ điểm thưởng (Cần tối thiểu 100 điểm)! Hãy tiếp tục chăm sóc bé nhé.');
      return;
    }
    setVirtualPet((p) => ({ ...p, points: p.points - 100 }));
    showToast(`🎁 Đã đổi thành công Voucher 50.000₫! Áp dụng cho lần mua sắm tiếp theo.`);
  };

  // Thêm/Sửa/Xóa sản phẩm trong Admin (Đạt)
  const handleAddProductAdmin = (newProd) => {
    setProducts((prev) => [newProd, ...prev]);
    showToast(`✅ Quản trị viên: Đã thêm mới "${newProd.name}" vào cửa hàng.`);
  };

  const handleUpdateProductAdmin = (updatedProd) => {
    setProducts((prev) => prev.map((p) => (p.id === updatedProd.id ? updatedProd : p)));
    if (selectedProduct?.id === updatedProd.id) {
      setSelectedProduct(updatedProd);
    }
    showToast(`📦 Đã cập nhật kho hàng "${updatedProd.name}" (Còn ${updatedProd.stock ?? 0}).`);
  };

  const handleDeleteProductAdmin = (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa sản phẩm/thú cưng này?')) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      showToast('Đã xóa sản phẩm thành công.');
    }
  };

  // Admin khóa / mở khóa tài khoản khách hàng
  const handleToggleUserLock = (userId) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const nextStatus = u.status === 'locked' ? 'active' : 'locked';
        showToast(
          nextStatus === 'locked'
            ? `🔒 Đã khóa tài khoản "${u.name}".`
            : `🔓 Đã mở khóa tài khoản "${u.name}".`
        );
        return { ...u, status: nextStatus };
      })
    );
  };

  // Khách hàng cập nhật thông tin tài khoản & đồng bộ vào Checkout
  const handleUpdateProfile = (profilePatch) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, ...profilePatch };
    setCurrentUser(updatedUser);
    setUsers((prev) =>
      prev.map((u) =>
        (currentUser.id && u.id === currentUser.id) || u.email === currentUser.email
          ? { ...u, ...profilePatch }
          : u
      )
    );
    setCustomerInfo((prev) => ({
      ...prev,
      phone: profilePatch.phone || prev.phone,
      address: profilePatch.address || prev.address,
    }));
    showToast('✓ Đã cập nhật hồ sơ tài khoản.');
  };

  // Hàm đặt lại toàn bộ tìm kiếm & bộ lọc (Vân)
  const handleResetFilters = () => {
    setActiveCategory('all');
    setPriceRange('all');
    setSortBy('default');
    setSearchTerm('');
  };

  // Bộ lọc sản phẩm (Vân & San San)
  const filteredProducts = useMemo(() => {
    let list = products.filter((prod) => {
      // 1. Lọc theo danh mục / Loài thú cưng
      const matchCategory = activeCategory === 'all' || prod.category === activeCategory;

      // 2. Lọc theo từ khóa tìm kiếm (tên, phân loại, mô tả, đặc điểm tags)
      const cleanSearch = searchTerm.toLowerCase().trim();
      let matchSearch = true;
      if (cleanSearch) {
        const inName = prod.name ? prod.name.toLowerCase().includes(cleanSearch) : false;
        const inCat = prod.categoryName ? prod.categoryName.toLowerCase().includes(cleanSearch) : false;
        const inDesc = prod.description ? prod.description.toLowerCase().includes(cleanSearch) : false;
        const inTags = prod.tags && Array.isArray(prod.tags)
          ? prod.tags.some((t) => t.toLowerCase().includes(cleanSearch))
          : false;
        matchSearch = inName || inCat || inDesc || inTags;
      }

      // 3. Lọc theo khoảng giá tiền
      let matchPrice = true;
      if (priceRange === 'under-1m') matchPrice = prod.price < 1000000;
      else if (priceRange === '1m-5m') matchPrice = prod.price >= 1000000 && prod.price <= 5000000;
      else if (priceRange === '5m-10m') matchPrice = prod.price > 5000000 && prod.price <= 10000000;
      else if (priceRange === 'above-10m') matchPrice = prod.price > 10000000;

      return matchCategory && matchSearch && matchPrice;
    });

    // 4. Sắp xếp danh sách kết quả
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating-desc') {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [products, activeCategory, searchTerm, priceRange, sortBy]);

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  // Cuộn đến phần sản phẩm
  const scrollToProducts = () => {
    setCurrentTab('home');
    setTimeout(() => {
      const el = document.getElementById('featured-products');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  return (
    <div className="app-container">
      {/* =========================================================
          1. HEADER (Tích hợp SearchBar của Vân, Cart & Auth của Trâm)
         ========================================================= */}
      <Header
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        totalCartCount={totalCartCount}
        wishlistCount={wishlist.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => {
          setAuthMode('login');
          setIsAuthOpen(true);
        }}
        onOpenAccount={() => setIsAccountOpen(true)}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        onOpenServiceModal={() => setIsServiceModalOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
        onNavigateTab={(tab) => {
          // Yêu cầu 1: Nếu user thường cố tình vào đường dẫn/tab admin, tự động điều hướng về trang chủ
          if (tab === 'admin' && currentUser?.role !== 'admin') {
            showToast('⛔ Bạn không có quyền truy cập Trang Quản Trị! (Chỉ dành cho Admin)');
            setCurrentTab('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }
          setCurrentTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        currentTab={currentTab}
      />

      {/* =========================================================
          NỘI DUNG CHÍNH THEO CÁC PHÂN HỆ
         ========================================================= */}

      {/* VIEW 1: TRANG CHỦ (Home) */}
      {currentTab === 'home' && (
        <main>
          {/* Banner Hero */}
          <section className="hero-section">
            <div className="container">
              <div className="hero-banner-card">
                <div className="hero-grid">
                  <div className="hero-text-content">
                    <div className="hero-badge-pill">
                      <span>✨</span> Cửa Hàng & Spa Thú Cưng Đạt Chuẩn 5 Sao
                    </div>

                    <h1 className="hero-title">
                      Ngôi Nhà Hạnh Phúc Cho <span className="hero-title-highlight">Thú Cưng Yêu Quý</span> Của Bạn
                    </h1>

                    <p className="hero-description">
                      Cung cấp các bé cún, mèo thuần chủng 100% khỏe mạnh đã tiêm phòng đủ mũi, cùng đầy đủ thức ăn dinh dưỡng nhập khẩu và dịch vụ spa cắt tỉa lông chuyên nghiệp nhất.
                    </p>

                    <div className="hero-cta-group">
                      <button className="btn-primary-cta" onClick={scrollToProducts}>
                        <span>🐾 Khám Phá Thú Cưng Ngay</span>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="5" y1="12" x2="19" y2="12"></line>
                          <polyline points="12 5 19 12 12 19"></polyline>
                        </svg>
                      </button>

                      <button className="btn-secondary-cta" onClick={() => setIsServiceModalOpen(true)}>
                        <span>✂️ Đặt Lịch Spa Làm Đẹp</span>
                      </button>
                    </div>

                    <div className="hero-stats-row">
                      <div className="stat-item">
                        <span className="stat-num">15,000<span>+</span></span>
                        <span className="stat-label">Bé cưng đã tìm thấy chủ</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-num">100<span>%</span></span>
                        <span className="stat-label">Cam kết thuần chủng & ngừa bệnh</span>
                      </div>
                      <div className="stat-item">
                        <span className="stat-num">4.9<span>/5★</span></span>
                        <span className="stat-label">Đánh giá từ khách hàng yêu pet</span>
                      </div>
                    </div>
                  </div>

                  <div className="hero-image-wrapper">
                    <div className="hero-main-photo-frame">
                      <img
                        src="https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=800&auto=format&fit=crop&q=80"
                        alt="Chó và mèo cưng đáng yêu"
                        className="hero-main-photo"
                      />
                    </div>

                    <div className="floating-badge badge-top-left">
                      <div className="floating-icon-circle yellow">⭐</div>
                      <div>
                        <div className="floating-badge-title">Đánh giá 5.0 Sao</div>
                        <div className="floating-badge-sub">Hơn 2,800 phản hồi tốt</div>
                      </div>
                    </div>

                    <div className="floating-badge badge-bottom-right">
                      <div className="floating-icon-circle green">🎁</div>
                      <div>
                        <div className="floating-badge-title">Tặng Quà 500k</div>
                        <div className="floating-badge-sub">Cho đơn đón cún & mèo mới</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Cam kết 4 dịch vụ vàng */}
          <section className="trust-features-section">
            <div className="container">
              <div className="trust-features-grid">
                <div className="trust-card">
                  <div className="trust-icon-box orange">🚚</div>
                  <div>
                    <div className="trust-title">Giao Hàng Siêu Tốc 2H</div>
                    <div className="trust-desc">Đưa đón thú cưng bằng xe chuyên dụng an toàn tuyệt đối</div>
                  </div>
                </div>

                <div className="trust-card">
                  <div className="trust-icon-box green">🛡️</div>
                  <div>
                    <div className="trust-title">Bảo Hành Sức Khỏe 30 Ngày</div>
                    <div className="trust-desc">Cam kết đổi bé mới nếu phát sinh bệnh truyền nhiễm Care/Parvo</div>
                  </div>
                </div>

                <div className="trust-card">
                  <div className="trust-icon-box blue">🩺</div>
                  <div>
                    <div className="trust-title">Bác Sĩ Thú Y Đồng Hành</div>
                    <div className="trust-desc">Tư vấn dinh dưỡng, tiêm chủng & khám định kỳ miễn phí</div>
                  </div>
                </div>

                <div className="trust-card">
                  <div className="trust-icon-box purple">💬</div>
                  <div>
                    <div className="trust-title">Hỗ Trợ Chăm Sóc 24/7</div>
                    <div className="trust-desc">Đội ngũ chuyên viên yêu thú cưng sẵn sàng hỗ trợ bất kỳ lúc nào</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Nút bật/tắt bộ lọc nâng cao */}
          <div className="container" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '16px' }}>
            <button
              onClick={() => setShowAdvancedFilter(!showAdvancedFilter)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: showAdvancedFilter ? '#ff6b35' : '#ffffff',
                color: showAdvancedFilter ? '#ffffff' : '#1e293b',
                padding: '8px 18px',
                borderRadius: '50px',
                border: '1.5px solid #fed7aa',
                fontWeight: '700',
                fontSize: '0.88rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              }}
            >
              <span>{showAdvancedFilter ? '✕ Đóng Bộ Lọc' : '⚙️ Bộ Lọc Nâng Cao (Vân)'}</span>
            </button>
          </div>

          {/* Khu vực Sản phẩm có thể kèm FilterSidebar */}
          <div className="container">
            <div style={{ display: 'grid', gridTemplateColumns: showAdvancedFilter ? '280px 1fr' : '1fr', gap: '30px', alignItems: 'start' }}>
              {showAdvancedFilter && (
                <FilterSidebar
                  selectedCategory={activeCategory}
                  setSelectedCategory={setActiveCategory}
                  priceRange={priceRange}
                  setPriceRange={setPriceRange}
                  sortBy={sortBy}
                  setSortBy={setSortBy}
                  searchTerm={searchTerm}
                  setSearchTerm={setSearchTerm}
                  totalResults={filteredProducts.length}
                  onResetFilters={handleResetFilters}
                />
              )}

              {/* Danh sách sản phẩm (San San) & Tích hợp Bộ lọc (Vân) */}
              <ProductList
                products={filteredProducts}
                activeCategory={activeCategory}
                setActiveCategory={setActiveCategory}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                priceRange={priceRange}
                setPriceRange={setPriceRange}
                sortBy={sortBy}
                setSortBy={setSortBy}
                onResetFilters={handleResetFilters}
                wishlist={wishlist}
                onToggleWishlist={handleToggleWishlist}
                onAddToCart={handleAddToCart}
                onSelectProduct={handleSelectProduct}
              />
            </div>
          </div>

          {/* Dịch vụ chăm sóc Spa */}
          <section className="services-section">
            <div className="container">
              <div style={{ textAlign: 'center', maxWidth: '680px', margin: '0 auto 20px' }}>
                <div className="section-tagline" style={{ justifyContent: 'center' }}>
                  <span>✨</span> Dịch Vụ Chuẩn 5 Sao
                </div>
                <h2 className="section-main-heading">
                  Chăm Sóc Thú Cưng <span>Toàn Diện & Chuyên Nghiệp</span>
                </h2>
                <p style={{ color: '#64748b', marginTop: '10px' }}>
                  Chúng tôi không chỉ cung cấp thú cưng mà còn đồng hành chăm lo trọn đời cho các bé bằng tất cả tình thương.
                </p>
              </div>

              <div className="services-grid">
                <div className="service-card s1">
                  <div className="service-icon-wrap">✂️</div>
                  <h3 className="service-title">Spa, Tắm & Cắt Tỉa Lông</h3>
                  <p className="service-desc">
                    Quy trình 10 bước chuẩn quốc tế: Tắm sấy khử mùi, vắt tuyến hôi, vệ sinh tai móng, cắt tỉa tạo kiểu hot trend cho bé cưng luôn thơm tho, xinh xắn.
                  </p>
                  <button className="service-action-link" onClick={() => setIsServiceModalOpen(true)}>
                    <span>Đặt lịch Spa ngay</span> &rarr;
                  </button>
                </div>

                <div className="service-card s2">
                  <div className="service-icon-wrap">🏥</div>
                  <h3 className="service-title">Khám Thú Y & Tiêm Chủng</h3>
                  <p className="service-desc">
                    Đội ngũ bác sĩ thú y giàu kinh nghiệm với trang thiết bị xét nghiệm, siêu âm hiện đại. Tiêm phòng vacxin đầy đủ, tẩy giun và cấp sổ theo dõi định kỳ.
                  </p>
                  <button className="service-action-link" onClick={() => setIsServiceModalOpen(true)}>
                    <span>Tư vấn bác sĩ miễn phí</span> &rarr;
                  </button>
                </div>

                <div className="service-card s3">
                  <div className="service-icon-wrap">🏨</div>
                  <h3 className="service-title">Khách Sạn Thú Cưng (Pet Hotel)</h3>
                  <p className="service-desc">
                    Phòng máy lạnh 24/24 có camera riêng theo dõi qua điện thoại. Chế độ dinh dưỡng cao cấp, vui chơi vận động ngoài trời hàng ngày khi bạn bận đi xa.
                  </p>
                  <button className="service-action-link" onClick={() => setIsServiceModalOpen(true)}>
                    <span>Xem phòng & bảng giá</span> &rarr;
                  </button>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* VIEW 2: CHI TIẾT SẢN PHẨM (San San) */}
      {currentTab === 'product-detail' && (
        <ProductDetail
          product={products.find((p) => p.id === selectedProduct?.id) || selectedProduct}
          onBack={() => setCurrentTab('home')}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
        />
      )}

      {/* VIEW 3: THANH TOÁN (Hiển) */}
      {currentTab === 'checkout' && (
        <div className="container" style={{ padding: '40px 20px 80px' }}>
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 30px' }}>
            <h2 className="section-main-heading">
              Thanh Toán & <span>Đón Bé Về Nhà</span>
            </h2>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '16px' }}>
              <button
                className={`tab-btn ${checkoutStep === 1 ? 'active' : ''}`}
                onClick={() => setCheckoutStep(1)}
              >
                1. Thông tin giao nhận
              </button>
              <button
                className={`tab-btn ${checkoutStep === 2 ? 'active' : ''}`}
                onClick={() => setCheckoutStep(2)}
              >
                2. Phương thức thanh toán
              </button>
            </div>
          </div>

          <div style={{ maxWidth: '780px', margin: '0 auto' }}>
            {checkoutStep === 1 ? (
              <CheckoutForm
                cartItems={cartItems}
                formData={customerInfo}
                setFormData={setCustomerInfo}
                onNextStep={() => setCheckoutStep(2)}
              />
            ) : (
              <PaymentMethods
                cartItems={cartItems}
                customerInfo={customerInfo}
                currentUser={currentUser}
                onConfirmOrder={handleConfirmOrder}
                onBackToForm={() => setCheckoutStep(1)}
              />
            )}
          </div>
        </div>
      )}

      {/* VIEW 4: TRA CỨU ĐƠN HÀNG (Vương & Đồng bộ Admin) */}
      {currentTab === 'tracking' && (
        <TrackingTimeline
          initialOrderId={currentOrderTrackingId}
          orders={orders}
        />
      )}

      {/* VIEW 5: QUẢN TRỊ ADMIN (Đạt & Phân quyền Role: Admin) */}
      {currentTab === 'admin' && (
        currentUser?.role === 'admin' ? (
          <AdminDashboard
            products={products}
            orders={orders}
            users={users}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onVerifyPayment={handleVerifyOrderPayment}
            onAddProduct={handleAddProductAdmin}
            onUpdateProduct={handleUpdateProductAdmin}
            onDeleteProduct={handleDeleteProductAdmin}
            onToggleUserLock={handleToggleUserLock}
            onBackToStore={() => setCurrentTab('home')}
          />
        ) : (
          <div className="container" style={{ padding: '80px 20px', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '14px' }}>⛔</div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#1e293b' }}>
              Truy Cập Bị Từ Chối!
            </h3>
            <p style={{ color: '#64748b', marginTop: '10px', maxWidth: '480px', margin: '10px auto 24px' }}>
              Chỉ tài khoản Quản trị viên (Admin) mới có quyền truy cập vào phân hệ này. Bạn đang đăng nhập với tài khoản người dùng thông thường hoặc chưa đăng nhập.
            </p>
            <button className="btn-primary-cta" onClick={() => setCurrentTab('home')}>
              ← Quay Về Trang Chủ
            </button>
          </div>
        )
      )}

      {/* VIEW 6: NUÔI THÚ CƯNG ẢO (Đạt & Vân) */}
      {currentTab === 'virtual-pet' && (
        <div className="container" style={{ padding: '20px 20px 80px' }}>
          <VirtualPetDashboard
            petState={virtualPet}
            setPetState={setVirtualPet}
            onClaimVoucher={handleClaimVoucher}
            onNavigateToShop={(actionType) => {
              if (actionType === 'cart') {
                setIsCartOpen(true);
              } else {
                setCurrentTab('home');
                scrollToProducts();
              }
            }}
          />
        </div>
      )}

      {/* VIEW 7: TƯ VẤN KÍCH THƯỚC (Trâm & San San) */}
      {currentTab === 'size-advisor' && (
        <SizeCalculator
          onSelectRecommendedCategory={(cat) => {
            setActiveCategory(cat);
            setCurrentTab('home');
            scrollToProducts();
          }}
        />
      )}

      {/* VIEW 8: ĐỀ XUẤT SẢN PHẨM / CHUẨN ĐOÁN (Hiển & Vương) */}
      {currentTab === 'recommender' && (
        <BehaviorAnalysis onAddComboToCart={handleAddToCart} />
      )}

      {/* =========================================================
          FOOTER (Thông tin đầy đủ các chi nhánh & CSKH)
         ========================================================= */}
      <Footer onSubscribeSuccess={() => showToast('🎉 Cảm ơn bạn! Mã voucher PETJOY10 đã gửi tới email.')} />

      {/* =========================================================
          MODALS & POPUPS
         ========================================================= */}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast-notice">
          <span>🐾</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Giỏ hàng Drawer / Modal (Trâm) */}
      <CartSidebar
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onProceedCheckout={handleProceedCheckout}
      />

      {/* Modal Đăng nhập / Đăng ký (Trâm & Phân quyền Role-based) */}
      {isAuthOpen && (
        <div className="modal-overlay" onClick={() => setIsAuthOpen(false)}>
          {authMode === 'login' ? (
            <Login
              users={users}
              onLoginSuccess={(user) => {
                const existingUser = users.find(
                  (u) =>
                    (u.email && user.email && u.email.toLowerCase() === user.email.toLowerCase()) ||
                    (u.id && user.id && u.id === user.id)
                );
                const syncedUser = existingUser || {
                  ...user,
                  id: user.id || `USR-${Date.now()}`,
                  status: user.status || 'active',
                  createdAt: new Date().toLocaleDateString('vi-VN'),
                };

                if (!existingUser && syncedUser.role !== 'admin') {
                  setUsers((prev) => [syncedUser, ...prev]);
                }

                setCurrentUser(syncedUser);
                setCustomerInfo((prev) => ({
                  ...prev,
                  fullName: prev.fullName || syncedUser.name || '',
                  phone: prev.phone || syncedUser.phone || '',
                  address: prev.address || syncedUser.address || '',
                }));
                setIsAuthOpen(false);
                showToast(
                  `🎉 Xin chào, ${syncedUser.name}! Đăng nhập thành công (${
                    syncedUser.role === 'admin' ? '👑 Quản Trị Viên' : 'Khách Hàng'
                  }).`
                );
              }}
              onSwitchToRegister={() => setAuthMode('register')}
              onClose={() => setIsAuthOpen(false)}
            />
          ) : (
            <Register
              onRegisterSuccess={(newUser) => {
                // Yêu cầu 1: Lưu tài khoản mới đăng ký với role: "user"
                setUsers((prev) => [newUser, ...prev]);
                setCurrentUser(newUser);
                setCustomerInfo((prev) => ({
                  ...prev,
                  fullName: prev.fullName || newUser.name || '',
                  phone: prev.phone || newUser.phone || '',
                }));
                setIsAuthOpen(false);
                showToast(
                  `🎉 Chúc mừng ${newUser.name} đã đăng ký tài khoản thành công với vai trò: Khách Hàng (User)!`
                );
              }}
              onSwitchToLogin={() => setAuthMode('login')}
              onClose={() => setIsAuthOpen(false)}
            />
          )}
        </div>
      )}

      {/* Modal Tài khoản Khách hàng & Lịch sử đơn hàng */}
      <AccountModal
        key={currentUser?.id || currentUser?.email || 'guest'}
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        currentUser={currentUser}
        orders={orders}
        virtualPetPoints={virtualPet.points}
        onUpdateProfile={handleUpdateProfile}
        onTrackOrder={(orderId) => {
          setCurrentOrderTrackingId(orderId);
          setCurrentTab('tracking');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Modal Đặt lịch Spa & Dịch vụ */}
      {isServiceModalOpen && (
        <div className="modal-overlay" onClick={() => setIsServiceModalOpen(false)}>
          <div className="modal-content-box" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setIsServiceModalOpen(false)}>
              ✕
            </button>
            <h3 className="modal-title">Đặt Lịch Spa & Chăm Sóc Thú Cưng</h3>
            <p className="modal-subtitle">
              Để lại thông tin, chuyên viên Spa PetCare Joy sẽ gọi xác nhận trong 10 phút!
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setIsServiceModalOpen(false);
                showToast('✨ Đã nhận lịch hẹn! Chuyên viên sẽ gọi xác nhận ngay.');
              }}
            >
              <div className="form-group">
                <label className="form-label">Họ tên chủ bé</label>
                <input type="text" required placeholder="VD: Hoàng Anh" className="form-input" />
              </div>

              <div className="form-group">
                <label className="form-label">Số điện thoại liên hệ</label>
                <input type="tel" required placeholder="0988 xxx xxx" className="form-input" />
              </div>

              <div className="form-group">
                <label className="form-label">Dịch vụ cần đặt</label>
                <select className="form-input" style={{ background: '#fff' }}>
                  <option>✂️ Spa, tắm dưỡng & cắt tỉa tạo kiểu lông</option>
                  <option>🏥 Khám thú y & Tiêm phòng vacxin</option>
                  <option>🏨 Khách sạn thú cưng (Pet Hotel cao cấp)</option>
                  <option>🦷 Vệ sinh răng miệng & Lấy cao răng</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Bé cưng là gì?</label>
                <input type="text" placeholder="VD: Bé Cún Poodle 4kg hoặc Bé Mèo Anh 3kg" className="form-input" />
              </div>

              <button type="submit" className="submit-btn-full">
                Xác Nhận Đặt Lịch Hẹn
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
