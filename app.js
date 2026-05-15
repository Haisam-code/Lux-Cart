let products = getProducts();
let cart = getCart();
let selectedCategory = "All";
let selectedReviewRating = 5;
let activeDetailProductId = null;
let activeGalleryIndex = 0;
let detailReviewRating = 5;

function saveCart() {
  setCart(cart);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function populateCategoryFilter() {
  const select = document.getElementById("categoryFilter");
  const panel = document.getElementById("categoryPanelList");
  const categories = getCategories();

  if (select) {
    select.innerHTML = categories
      .map(
        (cat) =>
          `<option value="${escapeHtml(cat)}" ${cat === selectedCategory ? "selected" : ""}>${escapeHtml(cat)}</option>`
      )
      .join("");
  }

  if (!panel) return;

  panel.innerHTML = categories
    .map(
      (cat) => `
<button type="button" class="category-chip glass ${cat === selectedCategory ? "active" : ""}" data-category="${escapeHtml(cat)}">
${escapeHtml(cat)}
</button>
`
    )
    .join("");

  panel.querySelectorAll(".category-chip").forEach((btn) => {
    btn.addEventListener("click", () => selectCategory(btn.dataset.category));
  });
}

function selectCategory(category) {
  selectedCategory = category;

  const select = document.getElementById("categoryFilter");
  if (select) select.value = category;

  populateCategoryFilter();
  renderProducts();
  closeCategoryModal();

  document.getElementById("productGrid")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function openCategoryModal() {
  populateCategoryFilter();
  document.getElementById("categoryModal")?.classList.add("active");
}

function closeCategoryModal() {
  document.getElementById("categoryModal")?.classList.remove("active");
}

function handleSearchSubmit(event) {
  event.preventDefault();
  renderProducts();
  document.getElementById("searchInput")?.blur();
  document.getElementById("productGrid")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function toggleChat(forceOpen) {
  const modal = document.getElementById("chatModal");
  if (!modal) return;

  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : !modal.classList.contains("active");

  modal.classList.toggle("active", shouldOpen);
  if (shouldOpen) {
    setTimeout(() => document.getElementById("chatInput")?.focus(), 100);
  }
}

function sendChatMessage(event) {
  event.preventDefault();
  const input = document.getElementById("chatInput");
  const messages = document.getElementById("chatMessages");
  if (!input || !messages) return;

  const text = input.value.trim();
  if (!text) return;

  messages.innerHTML += `<div class="chat-bubble user">${escapeHtml(text)}</div>`;
  input.value = "";

  const reply = getChatReply(text);
  messages.innerHTML += `<div class="chat-bubble assistant">${escapeHtml(reply)}</div>`;
  messages.scrollTop = messages.scrollHeight;
}

function getChatReply(text) {
  const q = text.toLowerCase();

  if (q.includes("delivery") || q.includes("shipping")) {
    return "Delivery is 80 TK for Dhaka and 150 TK for all other districts.";
  }
  if (q.includes("cart")) {
    const count = getCartCount(cart);
    return count
      ? `You have ${count} item(s) in your cart. Open Cart from the bottom bar to checkout.`
      : "Your cart is empty. Tap a product and use Add to Cart or Buy Now.";
  }
  if (q.includes("discount")) {
    return `Store-wide discount is ${getGlobalDiscount()}%. Product discounts may also apply.`;
  }

  const match = getProducts().find((p) => p.name.toLowerCase().includes(q));
  if (match) {
    return `${match.name} is ${getEffectivePrice(match)} TK (${match.category}). Tap it in the shop for photos and reviews.`;
  }

  return "Try searching by product name, or ask about delivery, cart, or discounts.";
}

function renderShopRating() {
  const block = document.getElementById("shopRatingBlock");
  if (!block) return;

  const { average, count } = getShopRating();
  block.innerHTML = `
<span class="star-rating">${renderStars(average)}</span>
<span class="rating-meta">${average || "—"} (${count} shop reviews)</span>
`;
}

function renderProducts() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;

  products = getProducts();
  const search = (document.getElementById("searchInput")?.value || "").toLowerCase();

  grid.innerHTML = "";

  products
    .filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(search);
      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .forEach((product) => {
      const effectivePrice = getEffectivePrice(product);
      const discount = getTotalDiscountPercent(product);
      const { average, count } = getProductRating(product.id);
      const thumb = getProductImages(product)[0] || "";

      grid.innerHTML += `
<article class="product-card glass" onclick="openProductDetail(${product.id})" onkeydown="if(event.key==='Enter')openProductDetail(${product.id})" tabindex="0" role="button" aria-label="View ${escapeHtml(product.name)}">
<img src="${thumb}" alt="${escapeHtml(product.name)}">
<div class="product-info">
<span class="category-tag">${escapeHtml(product.category)}</span>
<h2>${escapeHtml(product.name)}</h2>
<div class="star-rating">${renderStars(average)} <span class="rating-meta">(${count})</span></div>
<p class="price-line">
${discount > 0 ? `<s class="old-price">${product.price} TK</s>` : ""}
<strong>${effectivePrice} TK</strong>
</p>
<span class="view-details-hint">View Details →</span>
</div>
</article>
`;
    });

  updateCartUI();
}

function addToCart(id) {
  const quantity = cart.filter((item) => item.id === id).length;
  if (quantity >= 4) {
    alert("Maximum 4 units allowed");
    return false;
  }

  const product = getProducts().find((p) => p.id === id);
  if (!product) return false;

  cart.push(normalizeProduct(product));
  saveCart();
  renderProducts();
  updateDetailFooterState();
  return true;
}

function addToCartFromDetail() {
  if (!activeDetailProductId) return;
  if (addToCart(activeDetailProductId)) {
    closeProductDetail();
  }
}

function buyNowFromDetail() {
  if (!activeDetailProductId) return;
  if (addToCart(activeDetailProductId)) {
    window.location.href = "checkout.html";
  }
}

function changeCartQty(productId, delta) {
  if (delta > 0) {
    addToCart(productId);
    return;
  }

  const index = cart.findIndex((item) => item.id === productId);
  if (index === -1) return;

  cart.splice(index, 1);
  saveCart();
  renderProducts();
  renderCartDrawer();
  updateDetailFooterState();
  if (document.getElementById("orderForm")) {
    renderCheckoutSummary();
    updateCheckoutTotal();
  }
}

function updateCartUI() {
  const count = getCartCount(cart);

  ["cartCountDesktop", "cartCountMobile"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = count;
  });

  const totalEl = document.getElementById("cartDrawerTotal");
  if (totalEl) {
    totalEl.textContent = `Subtotal: ${getCartSubtotal(cart)} TK`;
  }

  renderCartDrawer();
}

function renderCartDrawer() {
  const container = document.getElementById("cartDrawerItems");
  if (!container) return;

  const grouped = getCartGrouped(cart);

  if (grouped.length === 0) {
    container.innerHTML = '<p class="muted">Your cart is empty.</p>';
    return;
  }

  container.innerHTML = grouped
    .map((item) => {
      const unitPrice = getEffectivePrice(item);
      const thumb = getProductImages(item)[0] || item.image;
      return `
<div class="cart-line glass">
<img src="${thumb}" alt="${escapeHtml(item.name)}">
<div class="cart-line-body">
<h3>${escapeHtml(item.name)}</h3>
<p>${unitPrice} TK each</p>
<div class="qty-control">
<button type="button" onclick="changeCartQty(${item.id}, -1)" aria-label="Decrease">−</button>
<span class="qty-value">${item.quantity}</span>
<button type="button" onclick="changeCartQty(${item.id}, 1)" aria-label="Increase" ${item.quantity >= 4 ? "disabled" : ""}>+</button>
</div>
<p class="line-total">Line total: ${unitPrice * item.quantity} TK</p>
</div>
</div>
`;
    })
    .join("");
}

function toggleCartDrawer(forceOpen) {
  const drawer = document.getElementById("cartDrawer");
  if (!drawer) return;

  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : !drawer.classList.contains("open");

  drawer.classList.toggle("open", shouldOpen);
  document.body.classList.toggle("drawer-open", shouldOpen);

  if (shouldOpen) renderCartDrawer();
}

function goToCheckout() {
  if (cart.length === 0) {
    alert("Add items to your cart first");
    return;
  }
  window.location.href = "checkout.html";
}

function openProductDetail(productId) {
  const product = getProducts().find((p) => p.id === productId);
  if (!product) return;

  activeDetailProductId = productId;
  activeGalleryIndex = 0;

  const modal = document.getElementById("productDetailModal");
  if (!modal) return;

  document.getElementById("detailCategory").textContent = product.category;
  document.getElementById("detailName").textContent = product.name;
  document.getElementById("detailSeller").textContent = `Seller: ${product.seller || "Admin"}`;
  document.getElementById("detailDescription").textContent = product.description;

  const discount = getTotalDiscountPercent(product);
  const effectivePrice = getEffectivePrice(product);
  document.getElementById("detailPrice").innerHTML = `
${discount > 0 ? `<s class="old-price">${product.price} TK</s>` : ""}
<strong>${effectivePrice} TK</strong>
${discount > 0 ? `<span class="discount-badge">-${discount}%</span>` : ""}
`;

  const { average, count } = getProductRating(product.id);
  document.getElementById("detailRatingSummary").innerHTML = `
${renderStars(average)}
<span class="rating-meta">${average || "—"} out of 5 · ${count} review${count === 1 ? "" : "s"}</span>
`;

  renderDetailGallery(product);
  renderDetailReviews(productId);
  initDetailReviewStars();
  updateDetailFooterState();

  document.getElementById("detailReviewAuthor").value = "";
  document.getElementById("detailReviewText").value = "";

  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.classList.add("detail-open");
}

function closeProductDetail() {
  const modal = document.getElementById("productDetailModal");
  if (!modal) return;

  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("detail-open");
  activeDetailProductId = null;
}

function updateDetailFooterState() {
  if (!activeDetailProductId) return;

  const qty = cart.filter((item) => item.id === activeDetailProductId).length;
  const atLimit = qty >= 4;
  const addBtn = document.getElementById("detailAddCartBtn");
  const buyBtn = document.getElementById("detailBuyNowBtn");

  if (addBtn) {
    addBtn.disabled = atLimit;
    addBtn.textContent = atLimit ? "Cart Limit Reached" : "Add to Cart";
  }
  if (buyBtn) {
    buyBtn.disabled = atLimit;
  }
}

function renderDetailGallery(product) {
  const images = getProductImages(product);
  const mainImg = document.getElementById("detailMainImage");
  const thumbs = document.getElementById("detailThumbnails");
  const prevBtn = document.getElementById("galleryPrev");
  const nextBtn = document.getElementById("galleryNext");

  if (!mainImg || !thumbs) return;

  if (images.length === 0) {
    mainImg.src = "";
    mainImg.alt = product.name;
    thumbs.innerHTML = "";
    if (prevBtn) prevBtn.style.display = "none";
    if (nextBtn) nextBtn.style.display = "none";
    return;
  }

  activeGalleryIndex = Math.min(activeGalleryIndex, images.length - 1);
  mainImg.src = images[activeGalleryIndex];
  mainImg.alt = `${product.name} image ${activeGalleryIndex + 1}`;

  const showNav = images.length > 1;
  if (prevBtn) prevBtn.style.display = showNav ? "flex" : "none";
  if (nextBtn) nextBtn.style.display = showNav ? "flex" : "none";

  thumbs.innerHTML = images
    .map(
      (url, index) => `
<button type="button" class="gallery-thumb glass ${index === activeGalleryIndex ? "active" : ""}" onclick="setGalleryIndex(${index})">
<img src="${url}" alt="Thumbnail ${index + 1}">
</button>
`
    )
    .join("");
}

function setGalleryIndex(index) {
  if (!activeDetailProductId) return;
  const product = getProducts().find((p) => p.id === activeDetailProductId);
  if (!product) return;

  const images = getProductImages(product);
  if (images.length === 0) return;

  activeGalleryIndex = (index + images.length) % images.length;
  renderDetailGallery(product);
}

function shiftGallery(delta) {
  if (!activeDetailProductId) return;
  const product = getProducts().find((p) => p.id === activeDetailProductId);
  if (!product) return;

  const images = getProductImages(product);
  if (images.length <= 1) return;

  setGalleryIndex(activeGalleryIndex + delta);
}

function renderDetailReviews(productId) {
  const list = document.getElementById("detailReviewsList");
  if (!list) return;

  const reviews = getProductReviews(productId);

  if (reviews.length === 0) {
    list.innerHTML = '<p class="muted">No reviews yet. Be the first to review!</p>';
    return;
  }

  list.innerHTML = reviews
    .slice()
    .reverse()
    .map(
      (review) => `
<div class="review-card glass">
<p class="star-rating">${renderStars(review.rating)}</p>
<p class="review-text">${escapeHtml(review.text || "No comment")}</p>
<p class="muted">— ${escapeHtml(review.author)} · ${new Date(review.createdAt).toLocaleDateString()}</p>
</div>
`
    )
    .join("");
}

function initDetailReviewStars() {
  const container = document.getElementById("detailReviewStars");
  const hidden = document.getElementById("detailReviewRating");
  if (!container || !hidden) return;

  const paint = (rating) => {
    detailReviewRating = rating;
    hidden.value = rating;
    container.innerHTML = renderStars(rating, true, "detailReviewRating");
    container.querySelectorAll(".star-btn").forEach((btn) => {
      btn.addEventListener("click", () => paint(Number(btn.dataset.rating)));
    });
  };

  paint(5);
}

function submitDetailReview() {
  if (!activeDetailProductId) return;

  const author = document.getElementById("detailReviewAuthor").value.trim();
  const text = document.getElementById("detailReviewText").value.trim();
  const rating = Number(document.getElementById("detailReviewRating").value) || 5;
  const product = getProducts().find((p) => p.id === activeDetailProductId);

  if (!author) {
    alert("Please enter your name");
    return;
  }

  const reviews = getReviews();
  reviews.push({
    id: Date.now(),
    type: "product",
    productId: activeDetailProductId,
    seller: product?.seller || "",
    rating: Math.min(5, Math.max(1, rating)),
    text,
    author,
    createdAt: new Date().toISOString(),
    hidden: false
  });

  setReviews(reviews);
  alert("Thank you for your review!");
  renderDetailReviews(activeDetailProductId);
  renderProducts();

  document.getElementById("detailReviewText").value = "";
  const { average, count } = getProductRating(activeDetailProductId);
  document.getElementById("detailRatingSummary").innerHTML = `
${renderStars(average)}
<span class="rating-meta">${average || "—"} out of 5 · ${count} review${count === 1 ? "" : "s"}</span>
`;
}

function initStarPicker(containerId, hiddenInputId) {
  const container = document.getElementById(containerId);
  const hidden = document.getElementById(hiddenInputId);
  if (!container || !hidden) return;

  const paint = (rating) => {
    selectedReviewRating = rating;
    hidden.value = rating;
    container.innerHTML = renderStars(rating, true, hiddenInputId);
    container.querySelectorAll(".star-btn").forEach((btn) => {
      btn.addEventListener("click", () => paint(Number(btn.dataset.rating)));
    });
  };

  paint(Number(hidden.value) || 5);
}

function openShopReview() {
  document.getElementById("reviewModalTitle").textContent = "Rate Lux Cart";
  document.getElementById("reviewType").value = "shop";
  document.getElementById("reviewProductId").value = "";
  document.getElementById("reviewSeller").value = "";
  document.getElementById("reviewText").value = "";
  initStarPicker("reviewStarPicker", "reviewRating");
  document.getElementById("reviewModal").classList.add("active");
}

function closeReviewModal() {
  document.getElementById("reviewModal").classList.remove("active");
}

function submitReview() {
  const author = document.getElementById("reviewAuthor").value.trim();
  const text = document.getElementById("reviewText").value.trim();
  const rating = Number(document.getElementById("reviewRating").value) || 5;
  const type = document.getElementById("reviewType").value;

  if (!author) {
    alert("Please enter your name");
    return;
  }

  const review = {
    id: Date.now(),
    type,
    rating: Math.min(5, Math.max(1, rating)),
    text,
    author,
    createdAt: new Date().toISOString(),
    hidden: false
  };

  const reviews = getReviews();
  reviews.push(review);
  setReviews(reviews);

  closeReviewModal();
  alert("Thank you for your review!");
  renderShopRating();
}

function bindNavAction(id, handler) {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", handler);
}

function initShop() {
  populateCategoryFilter();
  renderShopRating();

  const searchInput = document.getElementById("searchInput");
  if (searchInput) {
    searchInput.addEventListener("input", renderProducts);
  }

  bindNavAction("cartToggleDesktop", () => toggleCartDrawer());
  bindNavAction("cartToggleMobile", () => toggleCartDrawer());
  bindNavAction("categoryToggleDesktop", openCategoryModal);
  bindNavAction("categoryToggleMobile", openCategoryModal);
  bindNavAction("settingsToggleDesktop", () => toggleSettings(true));
  bindNavAction("chatToggleDesktop", () => toggleChat(true));
  bindNavAction("chatToggleMobile", () => toggleChat(true));
  bindNavAction("settingsToggleMobile", () => toggleSettings(true));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeProductDetail();
      closeCategoryModal();
      toggleChat(false);
      toggleSettings(false);
    }
  });

  const themeSelect = document.getElementById("themeSelect");
  if (themeSelect) {
    const theme = localStorage.getItem(LUX_KEYS.theme) || "dark";
    themeSelect.value = theme;
    if (theme === "light") {
      document.body.classList.add("light");
    }
    themeSelect.addEventListener("change", (e) => {
      localStorage.setItem(LUX_KEYS.theme, e.target.value);
      location.reload();
    });
  }

  products = getProducts();
  cart = getCart();
  renderProducts();
}

function initCheckout() {
  const form = document.getElementById("orderForm");
  if (!form) return;

  cart = getCart();
  populateDistrictList();
  renderCheckoutSummary();

  const districtInput = document.getElementById("districtInput");
  districtInput.addEventListener("input", updateCheckoutTotal);
  districtInput.addEventListener("change", updateCheckoutTotal);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    placeOrder();
  });

  updateCheckoutTotal();
}

function populateDistrictList() {
  const datalist = document.getElementById("districts");
  if (!datalist) return;

  datalist.innerHTML = LUX_DISTRICTS.map(
    (district) => `<option value="${district}"></option>`
  ).join("");
}

function updateCheckoutTotal() {
  const districtInput = document.getElementById("districtInput");
  const deliveryEl = document.getElementById("deliveryCharge");
  const totalEl = document.getElementById("totalPrice");
  const subtotalEl = document.getElementById("cartSubtotal");
  if (!deliveryEl || !totalEl) return;

  const delivery = getDeliveryFee(districtInput ? districtInput.value : "");
  const subtotal = getCartSubtotal(cart);
  const total = subtotal + delivery;

  if (subtotalEl) subtotalEl.textContent = subtotal;
  deliveryEl.textContent = delivery;
  totalEl.textContent = total;
}

function renderCheckoutSummary() {
  const list = document.getElementById("cartItems");
  const emptyMsg = document.getElementById("emptyCartMessage");
  const submitBtn = document.querySelector("#orderForm button[type='submit']");

  if (!list) return;

  const grouped = getCartGrouped(cart);

  if (grouped.length === 0) {
    list.innerHTML = "";
    if (emptyMsg) emptyMsg.style.display = "block";
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  if (emptyMsg) emptyMsg.style.display = "none";
  if (submitBtn) submitBtn.disabled = false;

  list.innerHTML = grouped
    .map((item) => {
      const unitPrice = getEffectivePrice(item);
      const thumb = getProductImages(item)[0] || item.image;
      return `
<div class="cart-line glass checkout-line">
<img src="${thumb}" alt="${escapeHtml(item.name)}">
<div class="cart-line-body">
<h3>${escapeHtml(item.name)}</h3>
<p class="qty-label">Quantity: <strong>${item.quantity}</strong></p>
<p>${unitPrice} TK × ${item.quantity} = ${unitPrice * item.quantity} TK</p>
<div class="qty-control">
<button type="button" onclick="changeCartQty(${item.id}, -1)">−</button>
<span class="qty-value">${item.quantity}</span>
<button type="button" onclick="changeCartQty(${item.id}, 1)" ${item.quantity >= 4 ? "disabled" : ""}>+</button>
</div>
</div>
</div>
`;
    })
    .join("");
}

function placeOrder() {
  if (cart.length === 0) {
    alert("Your cart is empty");
    return;
  }

  const district = document.getElementById("districtInput").value.trim();
  if (!district) {
    alert("Please select or enter a district");
    return;
  }

  const delivery = getDeliveryFee(district);
  const subtotal = getCartSubtotal(cart);
  const grouped = getCartGrouped(cart);

  const order = {
    id: Date.now(),
    name: document.getElementById("fullName").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    address: document.getElementById("address").value.trim(),
    district,
    thana: document.getElementById("thana").value.trim(),
    items: grouped.map((item) => ({
      ...item,
      unitPrice: getEffectivePrice(item),
      lineTotal: getEffectivePrice(item) * item.quantity
    })),
    subtotal,
    delivery,
    total: subtotal + delivery,
    placedAt: new Date().toISOString()
  };

  const orders = getOrders();
  orders.push(order);
  setOrders(orders);

  cart = [];
  saveCart();

  alert("Order placed successfully");
  window.location.href = "index.html";
}

function toggleSettings(forceOpen) {
  const modal = document.getElementById("settingsModal");
  if (!modal) return;

  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : !modal.classList.contains("active");

  modal.classList.toggle("active", shouldOpen);
}

if (document.getElementById("productGrid")) {
  initShop();
}

if (document.getElementById("orderForm")) {
  initCheckout();
}
