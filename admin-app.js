let password =
  localStorage.getItem(LUX_KEYS.adminPassword) || "buddy123";

function loginAdmin() {
  const value = document.getElementById("adminPassword").value;

  if (value === password) {
    document.getElementById("loginModal").classList.remove("active");
    document.getElementById("adminDashboard").style.display = "block";
    loadAdminPanel();
  } else {
    alert("Wrong Password");
  }
}

function changePassword() {
  const current = document.getElementById("currentPassword").value;
  const value = document.getElementById("newPassword").value.trim();
  const confirm = document.getElementById("confirmPassword").value.trim();

  if (current !== password) {
    alert("Current password is incorrect");
    return;
  }

  if (!value || value.length < 4) {
    alert("New password must be at least 4 characters");
    return;
  }

  if (value !== confirm) {
    alert("New passwords do not match");
    return;
  }

  password = value;
  localStorage.setItem(LUX_KEYS.adminPassword, value);
  document.getElementById("currentPassword").value = "";
  document.getElementById("newPassword").value = "";
  document.getElementById("confirmPassword").value = "";
  alert("Password updated successfully");
}

function getCategoryProductCount(categoryName) {
  if (categoryName === "All") {
    return getProducts().length;
  }
  return getProducts().filter((p) => p.category === categoryName).length;
}

function loadAdminPanel() {
  const discountInput = document.getElementById("globalDiscount");
  if (discountInput) {
    discountInput.value = getGlobalDiscount();
  }

  populateAdminCategorySelect();
  renderCategoryManager();
  renderAdminProducts();
  renderOrders();
  renderAdminReviews();
}

function saveGlobalDiscount() {
  const value = document.getElementById("globalDiscount").value;
  setGlobalDiscount(value);
  alert("Global discount saved");
  renderAdminProducts();
}

function populateAdminCategorySelect() {
  const select = document.getElementById("pCategory");
  if (!select) return;

  const options = getCategoryOptions();
  if (options.length === 0) {
    select.innerHTML = '<option value="">Add a category first</option>';
    return;
  }

  select.innerHTML = options
    .map((cat) => `<option value="${cat}">${cat}</option>`)
    .join("");
}

function renderCategoryManager() {
  const tbody = document.getElementById("categoryManagerBody");
  const tags = document.getElementById("categoryList");
  const categories = getCategories().filter((c) => c !== "All");

  if (tbody) {
    if (categories.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="3" class="muted">No categories yet. Add one above.</td></tr>';
    } else {
      tbody.innerHTML = categories
        .map((cat) => {
          const count = getCategoryProductCount(cat);
          const safe = cat.replace(/'/g, "\\'");
          return `
<tr>
<td><strong>${cat}</strong></td>
<td>${count}</td>
<td>
<button type="button" class="btn-secondary btn-sm" onclick="removeCategory('${safe}')">Delete</button>
</td>
</tr>
`;
        })
        .join("");
    }
  }

  if (tags) {
    tags.innerHTML = categories
      .map(
        (cat) => `
<span class="tag glass">${cat} <small>(${getCategoryProductCount(cat)})</small></span>
`
      )
      .join("");
  }
}

function addCategory() {
  const input = document.getElementById("newCategory");
  const name = input.value.trim();

  if (!name || name === "All") {
    alert("Enter a valid category name");
    return;
  }

  const categories = getCategories();
  if (categories.includes(name)) {
    alert("Category already exists");
    return;
  }

  categories.push(name);
  setCategories(categories);
  input.value = "";
  renderCategoryManager();
  populateAdminCategorySelect();
}

function removeCategory(name) {
  if (name === "All") return;

  const count = getCategoryProductCount(name);
  const msg =
    count > 0
      ? `Remove "${name}"? ${count} product(s) still use this label until you edit them.`
      : `Remove category "${name}"?`;

  if (!confirm(msg)) return;

  const categories = getCategories().filter((c) => c !== name);
  if (!categories.includes("All")) {
    categories.unshift("All");
  }
  setCategories(categories);
  renderCategoryManager();
  populateAdminCategorySelect();
}

function renderAdminProducts() {
  const products = getProducts();
  const container = document.getElementById("adminProducts");
  if (!container) return;

  container.innerHTML = "";

  products.forEach((product) => {
    const effective = getEffectivePrice(product);
    const discount = getTotalDiscountPercent(product);
    const { average, count } = getProductRating(product.id);

    container.innerHTML += `
<div class="payment-item glass">
<h3>${product.name}</h3>
<p>${product.category} · ${product.seller || "Admin"}</p>
<p>${effective} TK ${discount > 0 ? `(was ${product.price}, -${discount}%)` : ""}</p>
<p class="star-rating">${renderStars(average)} (${count} reviews)</p>
<button type="button" class="btn-secondary" onclick="deleteProduct(${product.id})">Delete</button>
</div>
`;
  });
}

function addProduct() {
  const category = document.getElementById("pCategory").value;
  if (!category) {
    alert("Select a category from Category Manager first");
    return;
  }

  const images = parseProductImages(
    document.getElementById("pImage").value.trim(),
    document.getElementById("pImages").value
  );

  if (images.length === 0) {
    alert("Add at least one image URL");
    return;
  }

  const products = getProducts();

  products.push({
    id: Date.now(),
    name: document.getElementById("pName").value.trim(),
    price: Number(document.getElementById("pPrice").value),
    image: images[0],
    images,
    description: document.getElementById("pDescription").value.trim(),
    category,
    seller: "Admin",
    discount: 0
  });

  setProducts(products);
  renderAdminProducts();
  renderCategoryManager();

  document.getElementById("pName").value = "";
  document.getElementById("pPrice").value = "";
  document.getElementById("pImage").value = "";
  document.getElementById("pImages").value = "";
  document.getElementById("pDescription").value = "";
}

function deleteProduct(id) {
  const products = getProducts().filter((p) => p.id !== id);
  setProducts(products);
  renderAdminProducts();
  renderCategoryManager();
}

function renderOrders() {
  const orders = getOrders();
  const table = document.getElementById("ordersTable");
  if (!table) return;

  table.innerHTML = "";

  if (orders.length === 0) {
    table.innerHTML = '<p class="muted">No orders yet.</p>';
    return;
  }

  orders.forEach((order) => {
    const items = (order.items || [])
      .map((item) => `${item.name} ×${item.quantity || 1}`)
      .join(", ");

    table.innerHTML += `
<div class="payment-item glass">
<h3>${order.name}</h3>
<p>${order.phone}</p>
<p>${order.address}</p>
<p>${order.district} · ${order.thana}</p>
<p>Items: ${items || "—"}</p>
<p>Total: ${order.total} TK</p>
</div>
`;
  });
}

function renderAdminReviews() {
  const container = document.getElementById("reviewsTable");
  if (!container) return;

  const reviews = getReviews();

  if (reviews.length === 0) {
    container.innerHTML = '<p class="muted">No reviews yet.</p>';
    return;
  }

  container.innerHTML = reviews
    .map((review) => {
      const product =
        review.type === "product"
          ? getProducts().find((p) => p.id === review.productId)
          : null;
      const label =
        review.type === "product"
          ? product?.name || `Product #${review.productId}`
          : "Lux Cart Shop";

      return `
<div class="payment-item glass ${review.hidden ? "review-hidden" : ""}">
<h3>${label}</h3>
<p class="star-rating">${renderStars(review.rating)} · ${review.type}</p>
<p>${review.text || "<em>No comment</em>"}</p>
<p class="muted">By ${review.author} · ${new Date(review.createdAt).toLocaleString()}</p>
<div class="review-actions">
<button type="button" class="btn-secondary" onclick="toggleReviewHidden(${review.id})">${review.hidden ? "Show" : "Hide"}</button>
<button type="button" class="btn-secondary" onclick="deleteReview(${review.id})">Delete</button>
</div>
</div>
`;
    })
    .join("");
}

function toggleReviewHidden(id) {
  const reviews = getReviews().map((r) =>
    r.id === id ? { ...r, hidden: !r.hidden } : r
  );
  setReviews(reviews);
  renderAdminReviews();
}

function deleteReview(id) {
  if (!confirm("Delete this review permanently?")) return;
  setReviews(getReviews().filter((r) => r.id !== id));
  renderAdminReviews();
}
