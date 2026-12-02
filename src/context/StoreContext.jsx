// src/context/StoreContext.jsx
// Single Source of Truth (Firebase Firestore + onSnapshot Realtime Sync) cho PetCare Joy
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { db } from '../firebase';
import { INITIAL_PRODUCTS, normalizeProduct } from '../data/products';
import { DEFAULT_ADMIN_USER, INITIAL_USERS } from '../data/mockData';

const StoreContext = createContext(null);

const STORAGE_KEYS = {
  CURRENT_USER: 'petcare_current_user',
  CART: 'petcare_cart',
  WISHLIST: 'petcare_wishlist',
};

// Loại bỏ toàn bộ giá trị undefined vì Firestore không chấp nhận undefined
const cleanForFirestore = (obj) => JSON.parse(JSON.stringify(obj));

// Map trạng thái chuẩn Tiếng Việt
const normalizeOrderStatus = (status) => {
  switch (status) {
    case 'pending':
    case 'Chờ xác nhận':
      return 'Chờ xác nhận';
    case 'shipping':
    case 'Đang giao':
      return 'Đang giao';
    case 'completed':
    case 'Hoàn thành':
      return 'Hoàn thành';
    case 'cancelled':
    case 'Đã hủy':
      return 'Đã hủy';
    default:
      return 'Chờ xác nhận';
  }
};

// Đọc an toàn từ localStorage cho phiên đăng nhập / giỏ hàng / wishlist
const safeLoadStorage = (key, getDefault, validateAndNormalize) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return getDefault();
    const parsed = JSON.parse(raw);
    return validateAndNormalize ? validateAndNormalize(parsed) : parsed;
  } catch (err) {
    console.warn(`Lỗi đọc localStorage [${key}], khôi phục mặc định:`, err);
    return getDefault();
  }
};

export function StoreProvider({ children }) {
  // 1. Bảng USERS (lắng nghe realtime từ Firestore)
  const [users, setUsers] = useState(INITIAL_USERS);
  const seededUsersRef = useRef(false);

  // 2. Bảng CURRENT_USER (giữ trong localStorage để F5 không bị đăng xuất)
  const [currentUser, setCurrentUser] = useState(() =>
    safeLoadStorage(
      STORAGE_KEYS.CURRENT_USER,
      () => null,
      (parsed) => {
        if (!parsed || typeof parsed !== 'object' || !parsed.email) return null;
        return parsed;
      }
    )
  );

  // 3. Bảng PRODUCTS (lắng nghe realtime từ Firestore)
  const [products, setProducts] = useState([]);
  const seededProductsRef = useRef(false);

  // 4. Bảng ORDERS (lắng nghe realtime từ Firestore)
  const [orders, setOrders] = useState([]);

  // 5. Giỏ hàng & Wishlist lưu bền vững trên trình duyệt
  const [cartItems, setCartItems] = useState(() =>
    safeLoadStorage(
      STORAGE_KEYS.CART,
      () => [],
      (parsed) => (Array.isArray(parsed) ? parsed.filter((i) => i && i.id) : [])
    )
  );

  const [wishlist, setWishlist] = useState(() =>
    safeLoadStorage(
      STORAGE_KEYS.WISHLIST,
      () => [],
      (parsed) => (Array.isArray(parsed) ? parsed : [])
    )
  );

  // =========================================================================
  // ĐỒNG BỘ REALTIME VỚI FIRESTORE (onSnapshot)
  // =========================================================================

  // Lắng nghe Collection `users`
  useEffect(() => {
    const usersCol = collection(db, 'users');
    const unsubscribe = onSnapshot(
      usersCol,
      async (snapshot) => {
        if (snapshot.empty) {
          if (!seededUsersRef.current) {
            seededUsersRef.current = true;
            try {
              await setDoc(
                doc(db, 'users', DEFAULT_ADMIN_USER.id),
                cleanForFirestore(DEFAULT_ADMIN_USER)
              );
            } catch (err) {
              console.error('Lỗi khởi tạo Admin mặc định trên Firestore:', err);
            }
          }
          setUsers([DEFAULT_ADMIN_USER]);
          return;
        }

        const loadedUsers = snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .filter((u) => u && u.email);

        const hasAdmin = loadedUsers.some(
          (u) => u.email.toLowerCase() === DEFAULT_ADMIN_USER.email.toLowerCase()
        );
        if (!hasAdmin && !seededUsersRef.current) {
          seededUsersRef.current = true;
          setDoc(
            doc(db, 'users', DEFAULT_ADMIN_USER.id),
            cleanForFirestore(DEFAULT_ADMIN_USER)
          ).catch((err) => console.error('Lỗi bổ sung Admin lên Firestore:', err));
          setUsers([DEFAULT_ADMIN_USER, ...loadedUsers]);
        } else {
          setUsers(loadedUsers);
        }
      },
      (err) => {
        console.error('Lỗi onSnapshot collection users:', err);
      }
    );

    return () => unsubscribe();
  }, []);

  // Lắng nghe Collection `products`
  useEffect(() => {
    const productsCol = collection(db, 'products');
    const unsubscribe = onSnapshot(
      productsCol,
      async (snapshot) => {
        if (snapshot.empty) {
          if (!seededProductsRef.current) {
            seededProductsRef.current = true;
            try {
              const batch = writeBatch(db);
              INITIAL_PRODUCTS.map(normalizeProduct)
                .filter(Boolean)
                .forEach((p) => {
                  batch.set(doc(db, 'products', String(p.id)), cleanForFirestore(p));
                });
              await batch.commit();
            } catch (err) {
              console.error('Lỗi đẩy INITIAL_PRODUCTS lên Firestore:', err);
            }
          }
          setProducts(INITIAL_PRODUCTS.map(normalizeProduct).filter(Boolean));
          return;
        }

        const loadedProducts = snapshot.docs
          .map((d) => {
            const raw = d.data();
            const parsedId = Number(d.id);
            const id = !Number.isNaN(parsedId) && String(parsedId) === d.id ? parsedId : d.id;
            return normalizeProduct({ ...raw, id });
          })
          .filter(Boolean)
          .sort((a, b) => {
            const aNum = Number(a.id) || 0;
            const bNum = Number(b.id) || 0;
            return aNum - bNum;
          });

        setProducts(loadedProducts);
      },
      (err) => {
        console.error('Lỗi onSnapshot collection products:', err);
      }
    );

    return () => unsubscribe();
  }, []);

  // Lắng nghe Collection `orders`
  useEffect(() => {
    const ordersCol = collection(db, 'orders');
    const unsubscribe = onSnapshot(
      ordersCol,
      (snapshot) => {
        const loadedOrders = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              ...data,
              id: data.id || d.id,
              status: normalizeOrderStatus(data.status),
              items: Array.isArray(data.items) ? data.items : [],
              stockRestored: Boolean(data.stockRestored),
            };
          })
          .sort((a, b) => {
            const timeA = a.createdAtISO ? new Date(a.createdAtISO).getTime() : 0;
            const timeB = b.createdAtISO ? new Date(b.createdAtISO).getTime() : 0;
            return timeB - timeA;
          });

        setOrders(loadedOrders);
      },
      (err) => {
        console.error('Lỗi onSnapshot collection orders:', err);
      }
    );

    return () => unsubscribe();
  }, []);

  // Lưu currentUser, cartItems, wishlist vào localStorage
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      }
    } catch (e) {
      console.error('Lỗi lưu currentUser:', e);
    }
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cartItems));
    } catch (e) {
      console.error('Lỗi lưu cart:', e);
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
    } catch (e) {
      console.error('Lỗi lưu wishlist:', e);
    }
  }, [wishlist]);

  // =========================================================================
  // 1. NGHIỆP VỤ XÁC THỰC & PHÂN QUYỀN (AUTH)
  // =========================================================================
  const login = useCallback(
    (identifier, password) => {
      const cleanId = (identifier || '').trim().toLowerCase();
      if (!cleanId || !password) {
        return { ok: false, message: 'Vui lòng nhập đầy đủ Email/SĐT và Mật khẩu!' };
      }

      const found = users.find(
        (u) =>
          (u.email?.toLowerCase() === cleanId ||
            (u.phone && u.phone.replace(/\s+/g, '') === cleanId.replace(/\s+/g, ''))) &&
          u.password === password
      );

      if (!found) {
        return {
          ok: false,
          message: 'Tài khoản hoặc mật khẩu không chính xác! Vui lòng kiểm tra lại hoặc đăng ký mới.',
        };
      }

      const sessionUser = {
        id: found.id,
        name: found.name,
        email: found.email,
        phone: found.phone || '',
        address: found.address || '',
        role: found.role || 'user',
      };
      setCurrentUser(sessionUser);
      return { ok: true, user: sessionUser };
    },
    [users]
  );

  const register = useCallback(
    ({ name, email, phone, password, address = '' }) => {
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanPhone = (phone || '').trim();
      const cleanName = (name || '').trim();

      if (!cleanName || !cleanEmail || !cleanPhone || !password) {
        return { ok: false, message: 'Vui lòng điền đầy đủ thông tin đăng ký!' };
      }
      if (password.length < 6) {
        return { ok: false, message: 'Mật khẩu phải có tối thiểu 6 ký tự!' };
      }

      const duplicate = users.some(
        (u) => u.email?.toLowerCase() === cleanEmail || (u.phone && u.phone === cleanPhone)
      );
      if (duplicate) {
        return { ok: false, message: 'Email hoặc Số điện thoại này đã được đăng ký!' };
      }

      const newUser = {
        id: `USR-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        address: address.trim(),
        password,
        role: 'user',
        createdAt: new Date().toLocaleDateString('vi-VN'),
      };

      // Ghi lên Firestore (onSnapshot sẽ tự cập nhật lại users realtime)
      setDoc(doc(db, 'users', newUser.id), cleanForFirestore(newUser)).catch((err) =>
        console.error('Lỗi lưu user lên Firestore:', err)
      );

      const sessionUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        address: newUser.address,
        role: 'user',
      };
      setCurrentUser(sessionUser);
      return { ok: true, user: sessionUser };
    },
    [users]
  );

  const loginSocial = useCallback(
    (provider) => {
      const socialEmail =
        provider === 'google' ? 'google.member@petcare.vn' : 'facebook.member@petcare.vn';
      const socialName = provider === 'google' ? 'Khách Google PetCare' : 'Khách Facebook PetCare';

      let existing = users.find((u) => u.email === socialEmail);
      if (!existing) {
        existing = {
          id: `USR-${Date.now()}`,
          name: socialName,
          email: socialEmail,
          phone: '0900 000 111',
          address: '',
          password: 'social_login_user',
          role: 'user',
          createdAt: new Date().toLocaleDateString('vi-VN'),
        };
        setDoc(doc(db, 'users', existing.id), cleanForFirestore(existing)).catch((err) =>
          console.error('Lỗi lưu social user lên Firestore:', err)
        );
      }

      const sessionUser = {
        id: existing.id,
        name: existing.name,
        email: existing.email,
        phone: existing.phone,
        address: existing.address || '',
        role: existing.role || 'user',
      };
      setCurrentUser(sessionUser);
      return { ok: true, user: sessionUser };
    },
    [users]
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);

  // =========================================================================
  // 2. NGHIỆP VỤ QUẢN LÝ KHO & SẢN PHẨM TRÊN FIRESTORE
  // =========================================================================
  const addProduct = useCallback((productData) => {
    const normalized = normalizeProduct({
      ...productData,
      id: productData.id || Date.now(),
    });
    if (!normalized) return null;

    setDoc(doc(db, 'products', String(normalized.id)), cleanForFirestore(normalized)).catch((err) =>
      console.error('Lỗi thêm sản phẩm lên Firestore:', err)
    );
    return normalized;
  }, []);

  const updateProduct = useCallback(
    (productId, updates) => {
      const target = products.find((p) => String(p.id) === String(productId));
      const merged = normalizeProduct({ ...(target || { id: productId }), ...updates });
      if (!merged) return;

      setDoc(doc(db, 'products', String(productId)), cleanForFirestore(merged), {
        merge: true,
      }).catch((err) => console.error('Lỗi cập nhật sản phẩm lên Firestore:', err));
    },
    [products]
  );

  const updateProductStock = useCallback((productId, nextStock) => {
    const safeStock = Math.max(0, Math.floor(Number(nextStock) || 0));
    updateDoc(doc(db, 'products', String(productId)), { stock: safeStock }).catch((err) =>
      console.error('Lỗi cập nhật stock trên Firestore:', err)
    );
  }, []);

  const deleteProduct = useCallback((productId) => {
    deleteDoc(doc(db, 'products', String(productId))).catch((err) =>
      console.error('Lỗi xóa sản phẩm trên Firestore:', err)
    );
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
  }, []);

  // =========================================================================
  // 3. NGHIỆP VỤ GIỎ HÀNG & KIỂM TRA TỒN KHO (CART)
  // =========================================================================
  const addToCart = useCallback(
    (product, qtyToAdd = 1) => {
      if (!product) return { ok: false, message: 'Sản phẩm không hợp lệ!' };

      const storeProd = products.find((p) => p.id === product.id);
      const availableStock = storeProd ? storeProd.stock : (product.stock ?? 10);

      if (availableStock <= 0) {
        return { ok: false, message: `Sản phẩm "${product.name}" hiện đã hết hàng (Sold Out)!` };
      }

      const currentInCartSameId = cartItems
        .filter((item) => item.id === product.id)
        .reduce((sum, item) => sum + item.quantity, 0);

      if (currentInCartSameId + qtyToAdd > availableStock) {
        return {
          ok: false,
          message: `Không thể thêm! "${product.name}" chỉ còn ${availableStock} sản phẩm trong kho (đã có ${currentInCartSameId} trong giỏ).`,
        };
      }

      setCartItems((prev) => {
        const existingIndex = prev.findIndex(
          (item) => item.id === product.id && (item.selectedSize || '') === (product.selectedSize || '')
        );
        if (existingIndex > -1) {
          return prev.map((item, idx) =>
            idx === existingIndex ? { ...item, quantity: item.quantity + qtyToAdd } : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: Number(product.price) || 0,
            costPrice:
              storeProd?.costPrice ??
              product.costPrice ??
              Math.round((Number(product.price) || 0) * 0.7),
            image: product.image,
            selectedSize: product.selectedSize,
            stock: availableStock,
            quantity: qtyToAdd,
          },
        ];
      });

      return { ok: true, message: `🐾 Đã thêm "${product.name}" vào giỏ hàng!` };
    },
    [products, cartItems]
  );

  const updateCartQty = useCallback(
    (productId, delta, selectedSize = undefined) => {
      const targetItem = cartItems.find(
        (item) => item.id === productId && (selectedSize === undefined || item.selectedSize === selectedSize)
      );
      if (!targetItem) return { ok: false };

      const storeProd = products.find((p) => p.id === productId);
      const availableStock = storeProd ? storeProd.stock : (targetItem.stock ?? 10);

      if (delta > 0) {
        const totalInCartSameId = cartItems
          .filter((item) => item.id === productId)
          .reduce((sum, item) => sum + item.quantity, 0);

        if (totalInCartSameId + delta > availableStock) {
          return {
            ok: false,
            message: `⚠️ Đạt giới hạn tồn kho! "${targetItem.name}" chỉ còn tối đa ${availableStock} sản phẩm.`,
          };
        }
      }

      setCartItems((prev) =>
        prev
          .map((item) => {
            if (item.id === productId && (selectedSize === undefined || item.selectedSize === selectedSize)) {
              const nextQty = item.quantity + delta;
              return nextQty > 0 ? { ...item, quantity: nextQty } : null;
            }
            return item;
          })
          .filter(Boolean)
      );

      return { ok: true };
    },
    [cartItems, products]
  );

  const removeCartItem = useCallback((productId, selectedSize = undefined) => {
    setCartItems((prev) =>
      prev.filter(
        (item) => !(item.id === productId && (selectedSize === undefined || item.selectedSize === selectedSize))
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const toggleWishlist = useCallback((productId) => {
    let added = false;
    setWishlist((prev) => {
      if (prev.includes(productId)) {
        added = false;
        return prev.filter((id) => id !== productId);
      } else {
        added = true;
        return [...prev, productId];
      }
    });
    return added;
  }, []);

  // =========================================================================
  // 4. NGHIỆP VỤ ĐẶT HÀNG & TỰ ĐỘNG TĂNG/GIẢM KHO TRÊN FIRESTORE
  // =========================================================================
  const placeOrder = useCallback(
    ({ customerInfo, paymentMethod, shippingFee: customShippingFee, discountAmount = 0, voucherCode = null }) => {
      if (!currentUser) {
        return {
          ok: false,
          requireLogin: true,
          message: 'Vui lòng đăng nhập hoặc đăng ký tài khoản để đặt hàng!',
        };
      }

      if (cartItems.length === 0) {
        return { ok: false, message: 'Giỏ hàng của bạn đang trống!' };
      }

      const qtyByProductId = {};
      for (const item of cartItems) {
        qtyByProductId[item.id] = (qtyByProductId[item.id] || 0) + item.quantity;
      }

      for (const [idStr, requestedQty] of Object.entries(qtyByProductId)) {
        const storeProd = products.find((p) => String(p.id) === String(idStr));
        if (storeProd && requestedQty > storeProd.stock) {
          return {
            ok: false,
            message: `Sản phẩm "${storeProd.name}" chỉ còn ${storeProd.stock} sản phẩm trong kho (bạn đang đặt ${requestedQty})!`,
          };
        }
      }

      const normalizedItems = cartItems.map((item) => {
        const storeProd = products.find((p) => p.id === item.id);
        const unitPrice = storeProd ? storeProd.price : item.price;
        const unitCost = storeProd ? storeProd.costPrice : (item.costPrice ?? Math.round(unitPrice * 0.7));
        return {
          id: item.id,
          name: item.name,
          price: unitPrice,
          costPrice: unitCost,
          quantity: item.quantity,
          image: item.image,
          selectedSize: item.selectedSize,
        };
      });

      const subtotal = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const shippingFee =
        typeof customShippingFee === 'number' ? customShippingFee : subtotal >= 500000 ? 0 : 50000;
      const safeDiscount = Math.max(0, Number(discountAmount) || 0);
      const totalAmount = Math.max(
        0,
        subtotal + shippingFee - (voucherCode === 'FREESHIP' ? 0 : safeDiscount)
      );

      const orderId = `PET-${Date.now().toString().slice(-6)}`;
      const newOrder = cleanForFirestore({
        id: orderId,
        orderId,
        userId: currentUser.id,
        customerName: (customerInfo?.fullName || currentUser.name || '').trim(),
        customerEmail: currentUser.email,
        phone: (customerInfo?.phone || currentUser.phone || '').trim(),
        deliveryAddress: customerInfo?.address
          ? `${customerInfo.address}${customerInfo.city ? `, ${customerInfo.city}` : ''}`
          : currentUser.address || 'Chưa cung cấp địa chỉ',
        deliveryTime: customerInfo?.deliveryTime || 'morning',
        note: customerInfo?.note || '',
        items: normalizedItems,
        petName: normalizedItems.map((i) => `${i.name} (x${i.quantity})`).join(', '),
        subtotal,
        shippingFee,
        discountAmount: safeDiscount,
        voucherCode,
        totalAmount,
        paymentMethod: paymentMethod || 'Thanh toán khi nhận hàng (COD)',
        status: 'Chờ xác nhận',
        stockRestored: false,
        createdAt: new Date().toLocaleTimeString('vi-VN') + ' ' + new Date().toLocaleDateString('vi-VN'),
        createdAtISO: new Date().toISOString(),
        estimatedArrival: 'Dự kiến sau khi Admin duyệt xuất chuồng',
        driverName: 'Nguyễn Văn Hùng (Tài xế chuyên dụng PetCare)',
        driverPhone: '0912 345 678',
        driverVehicle: 'Xe ô tô bán tải chuyên dụng máy lạnh (Biển số: 51A-987.65)',
      });

      // Ghi đơn hàng mới + Trừ stock đồng thời lên Firestore qua writeBatch
      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), newOrder);

      for (const [idStr, orderedQty] of Object.entries(qtyByProductId)) {
        const storeProd = products.find((p) => String(p.id) === String(idStr));
        if (storeProd) {
          const nextStock = Math.max(0, storeProd.stock - orderedQty);
          batch.update(doc(db, 'products', String(storeProd.id)), { stock: nextStock });
        }
      }

      batch.commit().catch((err) => console.error('Lỗi lưu đơn hàng & trừ kho lên Firestore:', err));

      // Cập nhật địa chỉ mặc định cho currentUser nếu trước đó chưa có
      if (customerInfo?.address && !currentUser.address) {
        const nextUser = { ...currentUser, address: newOrder.deliveryAddress };
        setCurrentUser(nextUser);
        updateDoc(doc(db, 'users', String(currentUser.id)), {
          address: newOrder.deliveryAddress,
        }).catch((err) => console.error('Lỗi cập nhật địa chỉ user:', err));
      }

      setCartItems([]);
      return { ok: true, order: newOrder };
    },
    [currentUser, cartItems, products]
  );

  // Chuyển trạng thái đơn hàng & Tự động hoàn kho khi Hủy đơn trên Firestore (chỉ hoàn 1 lần)
  const updateOrderStatus = useCallback(
    (orderId, rawNextStatus) => {
      const nextStatus = normalizeOrderStatus(rawNextStatus);
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) {
        return { ok: false, message: 'Không tìm thấy đơn hàng!' };
      }

      if (targetOrder.status === nextStatus) {
        return { ok: false, message: `Đơn hàng đã ở trạng thái "${nextStatus}".` };
      }

      if (targetOrder.status === 'Đã hủy') {
        return { ok: false, message: 'Đơn hàng đã bị hủy trước đó, không thể thay đổi trạng thái!' };
      }

      if (targetOrder.status === 'Hoàn thành' && nextStatus === 'Đã hủy') {
        return { ok: false, message: 'Không thể hủy đơn hàng đã hoàn thành!' };
      }

      // Nếu chuyển sang "Đã hủy" và chưa từng hoàn kho -> Cộng hoàn lại stock 1 lần duy nhất
      if (nextStatus === 'Đã hủy' && !targetOrder.stockRestored) {
        const restoreByProductId = {};
        for (const item of targetOrder.items || []) {
          restoreByProductId[item.id] = (restoreByProductId[item.id] || 0) + (Number(item.quantity) || 0);
        }

        const batch = writeBatch(db);
        batch.update(doc(db, 'orders', String(orderId)), {
          status: 'Đã hủy',
          stockRestored: true,
          cancelledAt:
            new Date().toLocaleTimeString('vi-VN') + ' ' + new Date().toLocaleDateString('vi-VN'),
        });

        for (const [idStr, restoreQty] of Object.entries(restoreByProductId)) {
          const existsInStore = products.some((p) => String(p.id) === String(idStr));
          if (existsInStore && restoreQty > 0) {
            batch.update(doc(db, 'products', String(idStr)), {
              stock: increment(restoreQty),
            });
          }
        }

        batch.commit().catch((err) => console.error('Lỗi hủy đơn & hoàn kho trên Firestore:', err));

        return {
          ok: true,
          restoredStock: true,
          message: `Đã hủy đơn ${orderId} và hoàn lại số lượng sản phẩm vào kho!`,
        };
      }

      // Chuyển trạng thái bình thường
      updateDoc(doc(db, 'orders', String(orderId)), {
        status: nextStatus,
        updatedAt:
          new Date().toLocaleTimeString('vi-VN') + ' ' + new Date().toLocaleDateString('vi-VN'),
      }).catch((err) => console.error('Lỗi cập nhật trạng thái đơn trên Firestore:', err));

      return {
        ok: true,
        message: `Đã cập nhật đơn ${orderId} sang trạng thái "${nextStatus}".`,
      };
    },
    [orders, products]
  );

  // Tiện ích Reset dữ liệu mẫu trên Firestore
  const resetDemoData = useCallback(() => {
    const batch = writeBatch(db);

    // Xóa toàn bộ đơn hàng hiện tại
    orders.forEach((o) => {
      batch.delete(doc(db, 'orders', String(o.id)));
    });

    // Xóa các user không phải Admin và đảm bảo Admin mặc định
    users.forEach((u) => {
      if (u.email?.toLowerCase() !== DEFAULT_ADMIN_USER.email.toLowerCase()) {
        batch.delete(doc(db, 'users', String(u.id)));
      }
    });
    batch.set(doc(db, 'users', DEFAULT_ADMIN_USER.id), cleanForFirestore(DEFAULT_ADMIN_USER));

    // Khôi phục danh sách sản phẩm mẫu
    products.forEach((p) => {
      batch.delete(doc(db, 'products', String(p.id)));
    });
    INITIAL_PRODUCTS.map(normalizeProduct)
      .filter(Boolean)
      .forEach((p) => {
        batch.set(doc(db, 'products', String(p.id)), cleanForFirestore(p));
      });

    batch.commit().catch((err) => console.error('Lỗi reset dữ liệu mẫu Firestore:', err));

    setCartItems([]);
    if (currentUser && currentUser.role !== 'admin') {
      setCurrentUser(null);
    }
  }, [orders, users, products, currentUser]);

  const value = {
    users,
    currentUser,
    products,
    orders,
    cartItems,
    wishlist,
    login,
    register,
    loginSocial,
    logout,
    addProduct,
    updateProduct,
    updateProductStock,
    deleteProduct,
    addToCart,
    updateCartQty,
    removeCartItem,
    clearCart,
    toggleWishlist,
    placeOrder,
    updateOrderStatus,
    resetDemoData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore phải được sử dụng bên trong StoreProvider!');
  }
  return ctx;
}
