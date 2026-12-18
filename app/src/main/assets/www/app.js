import { CreateMLCEngine } from "https://esm.run/@mlc-ai/web-llm";

const $ = (id) => document.getElementById(id);
let engine = null;
let history = [];
let useAstraOnce = false;
let deferredInstall = null;

function status(message) { $("status").textContent = message; }
function addMessage(role, text) {
  const wrap = document.createElement("div");
  wrap.className = `msg ${role}`;
  const who = document.createElement("div");
  who.className = "who";
  who.textContent = role === "user" ? "YOU" : "LOCAL AI";
  const body = document.createElement("div");
  body.textContent = text;
  wrap.append(who, body);
  $("messages").append(wrap);
  $("messages").scrollTop = $("messages").scrollHeight;
}
function setBusy(busy) {
  $("sendBtn").disabled = busy || (!engine && !useAstraOnce);
  $("loadBtn").disabled = busy;
}

async function loadModel() {
  const model = $("modelSelect").value;
  $("localBadge").textContent = "Loading";
  $("progress").style.width = "0%";
  status("Initializing WebGPU and downloading model files. Keep this tab open.");
  $("loadBtn").disabled = true;
  try {
    engine = await CreateMLCEngine(model, {
      initProgressCallback: (report) => {
        const pct = Math.max(0, Math.min(100, Math.round((report.progress || 0) * 100)));
        $("progress").style.width = `${pct}%`;
        status(report.text || `Loading model: ${pct}%`);
      }
    });
    $("localBadge").textContent = "Ready";
    $("localBadge").style.background = "#1e493b";
    $("localBadge").style.color = "#a8f0ce";
    status("Model ready. Chat can run locally on this phone.");
    $("sendBtn").disabled = false;
    $("loadBtn").textContent = "Reload model";
  } catch (err) {
    engine = null;
    $("localBadge").textContent = "Unavailable";
    status(`Could not load local model: ${err.message}. Check WebGPU support and free storage.`);
  } finally {
    $("loadBtn").disabled = false;
  }
}

async function askLocal(text) {
  history.push({ role: "user", content: text });
  const response = await engine.chat.completions.create({
    messages: history,
    temperature: 0.7,
    max_tokens: 700
  });
  const answer = response.choices?.[0]?.message?.content || "No response was returned.";
  history.push({ role: "assistant", content: answer });
  return answer;
}

async function askAstra(text) {
  const endpoint = $("astraEndpoint").value.trim();
  if (!endpoint) throw new Error("Add your private Astra backend URL first.");
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input: text })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Astra request failed.");
  return data.output_text || data.answer || "No text returned by Astra backend.";
}

$("loadBtn").addEventListener("click", loadModel);
$("chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = $("prompt").value.trim();
  if (!text || (!engine && !useAstraOnce)) return;
  $("prompt").value = "";
  addMessage("user", text);
  setBusy(true);
  try {
    const answer = useAstraOnce ? await askAstra(text) : await askLocal(text);
    addMessage("assistant", answer);
  } catch (err) {
    addMessage("assistant", `Request failed: ${err.message}`);
  } finally {
    useAstraOnce = false;
    $("astraBtn").textContent = "Use Astra for next message";
    setBusy(false);
  }
});
$("clearBtn").addEventListener("click", () => {
  history = [];
  $("messages").replaceChildren();
  const welcome = document.createElement("div");
  welcome.className = "welcome";
  welcome.textContent = "Conversation cleared.";
  $("messages").append(welcome);
});
$("astraBtn").addEventListener("click", () => {
  if (!$("astraEndpoint").value.trim()) {
    $("astraStatus").textContent = "A private backend URL is required. Do not enter an API key here.";
    return;
  }
  useAstraOnce = true;
  $("sendBtn").disabled = false;
  $("astraBtn").textContent = "Astra selected for next message ✓";
  $("astraStatus").textContent = "Next message will go to your configured backend. API usage may be billed.";
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstall = event;
  $("installBtn").classList.remove("hidden");
});
$("installBtn").addEventListener("click", async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  $("installBtn").classList.add("hidden");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
