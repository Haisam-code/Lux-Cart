function buildGeminiShopContext() {
  const products = getProducts();
  const categories = getCategories().filter((c) => c !== "All").join(", ");
  const cartCount = getCartCount(getCart());
  const productSummary = products
    .slice(0, 25)
    .map(
      (p) =>
        `• ${p.name} — ${getEffectivePrice(p)} TK, category: ${p.category}, seller: ${p.seller || "Admin"}`
    )
    .join("\n");

  return `You are the Lux Cart AI shopping assistant (premium e-commerce in Bangladesh).
Be friendly, concise, and helpful.

Store facts:
- Delivery: 80 TK inside Dhaka, 150 TK for all other districts in Bangladesh.
- Global store discount: ${getGlobalDiscount()}% (may combine with product discounts).
- Available categories: ${categories || "Electronics, Fashion, Gadgets"}
- Customer cart currently has ${cartCount} item(s).

Product catalog:
${productSummary || "No products listed yet."}

Help customers find products, explain prices, delivery, cart, categories, and how to checkout.
If asked something outside the store, politely redirect to shopping help.`;
}

async function askGemini(userMessage) {
  if (typeof LUX_GEMINI_API_KEY === "undefined" || !LUX_GEMINI_API_KEY) {
    throw new Error("Gemini API key not configured");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${LUX_GEMINI_MODEL}:generateContent?key=${LUX_GEMINI_API_KEY}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `${buildGeminiShopContext()}\n\nCustomer question: ${userMessage}`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 512
      }
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Gemini API error (${response.status})`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error("Empty response from Gemini");
  }

  return text.trim();
}
