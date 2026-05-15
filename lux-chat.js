function appendChatBubble(role, text, extraClass = "") {
  const messages = document.getElementById("chatMessages");
  if (!messages) return null;

  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${role} ${extraClass}`.trim();
  bubble.textContent = text;
  messages.appendChild(bubble);
  messages.scrollTop = messages.scrollHeight;
  return bubble;
}

async function sendChatMessage(event) {
  event.preventDefault();
  const input = document.getElementById("chatInput");
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  appendChatBubble("user", text);
  input.value = "";
  input.disabled = true;

  const sendBtn = document.querySelector(".chat-send-btn");
  if (sendBtn) sendBtn.disabled = true;

  const loading = appendChatBubble("assistant", "Gemini is thinking…", "loading");

  try {
    const reply = await askGemini(text);
    loading?.remove();
    appendChatBubble("assistant", reply);
  } catch (err) {
    loading?.remove();
    appendChatBubble(
      "assistant",
      `${getChatReply(text)}\n\n(Offline mode — Gemini: ${err.message || "unavailable"})`
    );
  }

  input.disabled = false;
  if (sendBtn) sendBtn.disabled = false;
  input.focus();
}
