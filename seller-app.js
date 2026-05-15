let sellerStarRating = 5;

function populateSellerCategories() {
  const select = document.getElementById("sellerCategory");
  if (!select) return;

  select.innerHTML = getCategoryOptions()
    .map((cat) => `<option value="${cat}">${cat}</option>`)
    .join("");
}

function uploadProduct() {
  const sellerName = document.getElementById("sellerName").value.trim();
  if (!sellerName) {
    alert("Enter your seller name first");
    return;
  }

  const images = parseProductImages(
    document.getElementById("sellerImage").value.trim(),
    document.getElementById("sellerImages").value
  );

  if (images.length === 0) {
    alert("Add at least one image URL");
    return;
  }

  const products = getProducts();

  products.push({
    id: Date.now(),
    name: document.getElementById("sellerProduct").value.trim(),
    price: Number(document.getElementById("sellerPrice").value),
    image: images[0],
    images,
    description: document.getElementById("sellerDescription").value.trim(),
    category: document.getElementById("sellerCategory").value,
    seller: sellerName,
    discount: Number(document.getElementById("sellerDiscount").value) || 0
  });

  setProducts(products);
  alert("Product uploaded");
  document.getElementById("sellerProduct").value = "";
  document.getElementById("sellerPrice").value = "";
  document.getElementById("sellerImage").value = "";
  document.getElementById("sellerImages").value = "";
  document.getElementById("sellerDescription").value = "";
  document.getElementById("sellerDiscount").value = "";
  renderSellerData();
}

function updateProductDiscount(productId, discount) {
  const seller = document.getElementById("sellerName").value.trim();
  const products = getProducts().map((p) => {
    if (p.id === productId && p.seller === seller) {
      return { ...p, discount: Math.min(99, Math.max(0, Number(discount) || 0)) };
    }
    return p;
  });

  setProducts(products);
  renderSellerData();
}

function renderSellerProducts(seller) {
  const container = document.getElementById("sellerProducts");
  if (!container) return;

  const products = getProducts().filter((p) => p.seller === seller);

  if (products.length === 0) {
    container.innerHTML = '<p class="muted">No products yet.</p>';
    return;
  }

  container.innerHTML = products
    .map((product) => {
      const { average, count } = getProductRating(product.id);
      return `
<div class="payment-item glass">
<h3>${product.name}</h3>
<p>${product.category} · ${getEffectivePrice(product)} TK</p>
<p class="star-rating">${renderStars(average)} (${count} reviews)</p>
<label class="discount-label">Product discount %</label>
<div class="inline-form">
<input type="number" min="0" max="99" value="${product.discount || 0}" id="disc-${product.id}">
<button type="button" class="btn-primary" onclick="updateProductDiscount(${product.id}, document.getElementById('disc-${product.id}').value)">Save</button>
</div>
</div>
`;
    })
    .join("");
}

function renderSellerReviews(seller) {
  const container = document.getElementById("sellerReviews");
  if (!container) return;

  const productIds = getProducts()
    .filter((p) => p.seller === seller)
    .map((p) => p.id);

  const reviews = getReviews().filter(
    (r) =>
      !r.hidden &&
      ((r.type === "product" && productIds.includes(r.productId)) ||
        (r.type === "seller" && r.seller === seller))
  );

  if (reviews.length === 0) {
    container.innerHTML = '<p class="muted">No reviews for your products yet.</p>';
    return;
  }

  container.innerHTML = reviews
    .map((review) => {
      const product = getProducts().find((p) => p.id === review.productId);
      const title =
        review.type === "product"
          ? product?.name || "Product"
          : "Lux Cart (Seller)";

      return `
<div class="payment-item glass">
<h3>${title}</h3>
<p class="star-rating">${renderStars(review.rating)}</p>
<p>${review.text || "<em>No comment</em>"}</p>
<p class="muted">By ${review.author}</p>
</div>
`;
    })
    .join("");
}

function renderSellerData() {
  const seller = document.getElementById("sellerName").value.trim();
  const orders = getOrders();
  const container = document.getElementById("sellerOrders");
  if (!container) return;

  container.innerHTML = "";
  renderSellerProducts(seller);
  renderSellerReviews(seller);

  if (!seller) {
    document.getElementById("sellerRevenue").innerText = "0 TK";
    return;
  }

  let revenue = 0;

  orders.forEach((order) => {
    (order.items || []).forEach((item) => {
      if (item.seller === seller) {
        const qty = item.quantity || 1;
        const unit = item.unitPrice != null ? item.unitPrice : getEffectivePrice(item);
        revenue += unit * qty;

        container.innerHTML += `
<div class="payment-item glass">
<h3>${item.name}</h3>
<p>Qty: ${qty} · ${unit * qty} TK</p>
</div>
`;
      }
    });
  });

  document.getElementById("sellerRevenue").innerText = revenue + " TK";
}

function initSellerStarPicker() {
  const container = document.getElementById("sellerStarPicker");
  const hidden = document.getElementById("sellerReviewRating");
  if (!container || !hidden) return;

  const paint = (rating) => {
    sellerStarRating = rating;
    hidden.value = rating;
    container.innerHTML = renderStars(rating, true, "sellerReviewRating");
    container.querySelectorAll(".star-btn").forEach((btn) => {
      btn.addEventListener("click", () => paint(Number(btn.dataset.rating)));
    });
  };

  paint(5);
}

function openSellerShopReview() {
  const seller = document.getElementById("sellerName").value.trim();
  if (!seller) {
    alert("Enter your seller name first");
    return;
  }
  initSellerStarPicker();
  document.getElementById("sellerReviewModal").classList.add("active");
}

function closeSellerReviewModal() {
  document.getElementById("sellerReviewModal").classList.remove("active");
}

function submitSellerShopReview() {
  const seller = document.getElementById("sellerName").value.trim();
  const author = document.getElementById("sellerReviewAuthor").value.trim();
  const text = document.getElementById("sellerReviewText").value.trim();
  const rating = Number(document.getElementById("sellerReviewRating").value) || 5;

  if (!seller || !author) {
    alert("Enter seller name and your name");
    return;
  }

  const reviews = getReviews();
  reviews.push({
    id: Date.now(),
    type: "seller",
    seller,
    rating: Math.min(5, Math.max(1, rating)),
    text,
    author,
    createdAt: new Date().toISOString(),
    hidden: false
  });

  setReviews(reviews);
  closeSellerReviewModal();
  alert("Review submitted");
  renderSellerReviews(seller);
}

populateSellerCategories();
initSellerStarPicker();

const sellerNameInput = document.getElementById("sellerName");
if (sellerNameInput) {
  sellerNameInput.addEventListener("input", renderSellerData);
}
