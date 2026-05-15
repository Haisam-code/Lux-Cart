const LUX_KEYS = {
  products: "luxProducts",
  orders: "luxOrders",
  cart: "luxCart",
  theme: "luxTheme",
  adminPassword: "luxAdminPassword",
  categories: "luxCategories",
  reviews: "luxReviews",
  settings: "luxSettings"
};

const DEFAULT_CATEGORIES = ["All", "Electronics", "Cloth", "Fashion", "Gadgets"];

const DEFAULT_SETTINGS = {
  globalDiscount: 0
};

const DEFAULT_PRODUCTS = [
  {
    id: 1,
    name: "Luxury Headphone",
    price: 2400,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
      "https://images.unsplash.com/photo-1484704849701-f962a86c4e7c",
      "https://images.unsplash.com/photo-1546435770-a3e426bf472b"
    ],
    description:
      "Premium over-ear headphones with active noise cancellation, 40-hour battery life, and studio-grade sound for music and calls.",
    seller: "Admin",
    category: "Electronics",
    discount: 0
  },
  {
    id: 2,
    name: "Smart Watch",
    price: 3200,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30",
      "https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d"
    ],
    description:
      "Elegant smartwatch with health tracking, GPS, water resistance, and a vibrant AMOLED display that stays readable in sunlight.",
    seller: "Admin",
    category: "Gadgets",
    discount: 0
  }
];

const LUX_DISTRICTS = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura",
  "Brahmanbaria", "Chandpur", "Chattogram", "Chuadanga", "Cox's Bazar",
  "Cumilla", "Dhaka", "Dinajpur", "Faridpur", "Feni", "Gaibandha",
  "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore", "Jhalokati",
  "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj",
  "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur",
  "Magura", "Manikganj", "Meherpur", "Moulvibazar", "Munshiganj",
  "Mymensingh", "Naogaon", "Narail", "Narayanganj", "Narsingdi",
  "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna", "Panchagarh",
  "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi", "Rangamati", "Rangpur",
  "Satkhira", "Shariatpur", "Sherpur", "Sirajganj", "Sunamganj", "Sylhet",
  "Tangail", "Thakurgaon"
];

function getSettings() {
  const stored = localStorage.getItem(LUX_KEYS.settings);
  if (!stored) {
    setSettings(DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS };
  }
  return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
}

function setSettings(settings) {
  localStorage.setItem(LUX_KEYS.settings, JSON.stringify(settings));
}

function getGlobalDiscount() {
  return Number(getSettings().globalDiscount) || 0;
}

function setGlobalDiscount(percent) {
  const settings = getSettings();
  settings.globalDiscount = Math.min(99, Math.max(0, Number(percent) || 0));
  setSettings(settings);
}

function getCategories() {
  const stored = localStorage.getItem(LUX_KEYS.categories);
  if (!stored) {
    setCategories(DEFAULT_CATEGORIES);
    return [...DEFAULT_CATEGORIES];
  }
  return JSON.parse(stored);
}

function setCategories(categories) {
  localStorage.setItem(LUX_KEYS.categories, JSON.stringify(categories));
}

function getCategoryOptions() {
  return getCategories().filter((c) => c !== "All");
}

function getProducts() {
  const stored = localStorage.getItem(LUX_KEYS.products);
  if (!stored) {
    setProducts(DEFAULT_PRODUCTS);
    return [...DEFAULT_PRODUCTS];
  }
  return JSON.parse(stored).map(normalizeProduct);
}

function parseProductImages(primaryUrl, extraInput) {
  const combined = [
    primaryUrl,
    ...(extraInput || "")
      .split(/[\n,]+/)
      .map((url) => url.trim())
      .filter(Boolean)
  ].filter(Boolean);

  const unique = [...new Set(combined)];
  return unique.slice(0, 5);
}

function getProductImages(product) {
  if (Array.isArray(product.images) && product.images.length > 0) {
    return product.images.filter(Boolean).slice(0, 5);
  }
  if (product.image) {
    return [product.image];
  }
  return [];
}

function normalizeProduct(product) {
  const images = getProductImages(product);
  return {
    ...product,
    category: product.category || "Gadgets",
    discount: Number(product.discount) || 0,
    price: Number(product.price) || 0,
    description:
      product.description ||
      "Premium quality product from Lux Cart. Crafted for comfort, performance, and everyday elegance.",
    images,
    image: images[0] || product.image || ""
  };
}

function getProductReviews(productId) {
  return getReviews().filter(
    (r) => !r.hidden && r.type === "product" && r.productId === productId
  );
}

function setProducts(products) {
  localStorage.setItem(
    LUX_KEYS.products,
    JSON.stringify(products.map(normalizeProduct))
  );
}

function getOrders() {
  const stored = localStorage.getItem(LUX_KEYS.orders);
  return stored ? JSON.parse(stored) : [];
}

function setOrders(orders) {
  localStorage.setItem(LUX_KEYS.orders, JSON.stringify(orders));
}

function getCart() {
  const stored = localStorage.getItem(LUX_KEYS.cart);
  return stored ? JSON.parse(stored) : [];
}

function setCart(cart) {
  localStorage.setItem(LUX_KEYS.cart, JSON.stringify(cart));
}

function getReviews() {
  const stored = localStorage.getItem(LUX_KEYS.reviews);
  return stored ? JSON.parse(stored) : [];
}

function setReviews(reviews) {
  localStorage.setItem(LUX_KEYS.reviews, JSON.stringify(reviews));
}

function getDeliveryFee(district) {
  const normalized = (district || "").trim().toLowerCase();
  return normalized === "dhaka" ? 80 : 150;
}

function getTotalDiscountPercent(product) {
  const global = getGlobalDiscount();
  const productDiscount = Number(product?.discount) || 0;
  return Math.min(99, global + productDiscount);
}

function getEffectivePrice(product) {
  const base = Number(product.price) || 0;
  const discount = getTotalDiscountPercent(product);
  return Math.round(base * (1 - discount / 100));
}

function getCartGrouped(cart = getCart()) {
  const groups = new Map();

  cart.forEach((item) => {
    const normalized = normalizeProduct(item);
    if (!groups.has(normalized.id)) {
      groups.set(normalized.id, { ...normalized, quantity: 0 });
    }
    groups.get(normalized.id).quantity += 1;
  });

  return [...groups.values()];
}

function getCartCount(cart = getCart()) {
  return cart.length;
}

function getCartSubtotal(cart = getCart()) {
  return getCartGrouped(cart).reduce(
    (sum, item) => sum + getEffectivePrice(item) * item.quantity,
    0
  );
}

function getProductRating(productId) {
  const reviews = getReviews().filter(
    (r) => !r.hidden && r.type === "product" && r.productId === productId
  );
  if (reviews.length === 0) return { average: 0, count: 0 };
  const average =
    reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length;
  return { average: Math.round(average * 10) / 10, count: reviews.length };
}

function getShopRating() {
  const reviews = getReviews().filter(
    (r) => !r.hidden && (r.type === "shop" || r.type === "seller")
  );
  if (reviews.length === 0) return { average: 0, count: 0 };
  const average =
    reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length;
  return { average: Math.round(average * 10) / 10, count: reviews.length };
}

function renderStars(rating, interactive = false, name = "rating") {
  const stars = [];
  for (let i = 1; i <= 5; i++) {
    const filled = i <= Math.round(rating);
    if (interactive) {
      stars.push(
        `<button type="button" class="star-btn" data-rating="${i}" data-name="${name}" aria-label="${i} stars">${
          filled ? "★" : "☆"
        }</button>`
      );
    } else {
      stars.push(`<span class="star ${filled ? "filled" : ""}">${filled ? "★" : "☆"}</span>`);
    }
  }
  return stars.join("");
}
