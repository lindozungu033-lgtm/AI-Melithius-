// ---- Gemini connection (via Cloudflare Worker) ----
const API = "https://melithius.lindozungu033.workers.dev";

processCommand = async function (text, spoken) {
  if (!text.trim()) return;
  addMessage(text, "user");
  const link = linkFor(text);

  if (link) {
    const answer = "Tap the link to continue.";
    addMessage(answer, "assistant");
    const a = document.createElement("a");
    a.href = link.url; a.target = "_blank"; a.rel = "noopener"; a.textContent = link.label;
    chat.lastElementChild.lastElementChild.append(a);
    chat.scrollTop = chat.scrollHeight;
    if (spoken) speak(answer);
    return;
  }

  let answer;
  try {
    const r = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: store.load().slice(-10) })
    });
    answer = (await r.json()).reply;
  } catch (e) {
    answer = reply(text); // offline fallback to the old built-in replies
  }
  addMessage(answer || reply(text), "assistant");
  if (spoken) speak(answer);
};
