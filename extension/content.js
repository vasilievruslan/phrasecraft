let activeField = null;
let trigger = null;
let panel = null;
let tone = "friendly";

chrome.runtime.onMessage.addListener(message => {
  if (message.type === "toggle") {
    if (activeField) openPanel();
  }
});

function isEditable(element) {
  return element && (
    element.matches("textarea,input:not([type=checkbox]):not([type=radio]):not([type=button])") ||
    element.isContentEditable
  );
}

function getFieldValue(element) {
  if (!element) return "";
  return element.isContentEditable ? element.innerText : element.value;
}

function setFieldValue(element, value) {
  if (element.isContentEditable) {
    element.focus();
    element.textContent = value;
    element.dispatchEvent(new InputEvent("input", {bubbles:true,inputType:"insertText",data:value}));
  } else {
    element.focus();
    element.value = value;
    element.dispatchEvent(new Event("input", {bubbles:true}));
  }
}

function createTrigger() {
  if (trigger) return trigger;
  trigger = document.createElement("button");
  trigger.className = "phrasecraft-trigger";
  trigger.type = "button";
  trigger.innerHTML = "<i>P</i><span>Phrasecraft</span>";
  trigger.addEventListener("mousedown", event => event.preventDefault());
  trigger.addEventListener("click", openPanel);
  document.documentElement.appendChild(trigger);
  return trigger;
}

function positionFor(element) {
  if (!trigger || !element) return;
  const rect = element.getBoundingClientRect();
  const left = Math.max(8, Math.min(window.innerWidth - 130, rect.right - 122));
  const top = rect.top > 38 ? rect.top - 38 : rect.bottom + 8;
  trigger.style.left = `${left}px`;
  trigger.style.top = `${top}px`;
  trigger.style.display = "flex";
}

document.addEventListener("focusin", event => {
  if (!isEditable(event.target)) return;
  activeField = event.target;
  createTrigger();
  positionFor(activeField);
});

document.addEventListener("focusout", event => {
  setTimeout(() => {
    if (!activeField || (!activeField.contains(document.activeElement) && document.activeElement !== activeField)) {
      if (trigger) trigger.style.display = "none";
    }
  }, 120);
});

window.addEventListener("resize", () => {
  if (activeField) positionFor(activeField);
  if (panel) positionPanel();
});
window.addEventListener("scroll", () => {
  if (activeField) positionFor(activeField);
  if (panel) positionPanel();
}, true);

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && panel) closePanel();
});

function positionPanel() {
  if (!activeField || !panel) return;
  const rect = activeField.getBoundingClientRect();
  const width = 360;
  const height = panel.offsetHeight || 260;
  let left = rect.right - width;
  if (left < 8) left = 8;
  if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
  let top = rect.top - height - 8;
  if (top < 8) top = rect.bottom + 8;
  if (top + height > window.innerHeight - 8) top = Math.max(8, window.innerHeight - height - 8);
  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;
}

function closePanel() {
  panel?.remove();
  panel = null;
}

async function openPanel() {
  if (!activeField) return;
  if (panel) { closePanel(); return; }
  panel = document.createElement("div");
  panel.className = "phrasecraft-panel";
  panel.innerHTML = `
    <div class="phrasecraft-head"><strong>Phrasecraft</strong><span>context-aware</span><button class="phrasecraft-close" type="button">×</button></div>
    <div class="phrasecraft-tones">
      <button class="phrasecraft-tone active" data-tone="friendly" type="button">Friendly</button>
      <button class="phrasecraft-tone" data-tone="warm" type="button">Warm</button>
      <button class="phrasecraft-tone" data-tone="professional" type="button">Professional</button>
    </div>
    <div class="phrasecraft-loading">Thinking with this conversation…</div>`;
  document.documentElement.appendChild(panel);
  positionPanel();
  panel.querySelector(".phrasecraft-close").addEventListener("click", closePanel);
  panel.querySelectorAll(".phrasecraft-tone").forEach(button => button.addEventListener("click", () => {
    panel.querySelectorAll(".phrasecraft-tone").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    tone = button.dataset.tone;
    generateSuggestions();
  }));
  generateSuggestions();
}

function extractContext() {
  const activeText = getFieldValue(activeField);
  let nodes = [];
  if (location.hostname.includes("slack.com")) {
    nodes = Array.from(document.querySelectorAll('[data-qa="message_content"], [data-qa="virtual-list-item"], .p-rich_text_block'));
  } else {
    nodes = Array.from(document.querySelectorAll('[role="log"] [role="listitem"], [role="article"], [data-message], [data-testid*="message"]'));
  }
  let context = nodes
    .map(node => node.innerText || node.textContent || "")
    .map(value => value.replace(/\s+/g," ").trim())
    .filter(value => value && value !== activeText)
    .slice(-12)
    .join("\n");
  if (!context) {
    context = document.body.innerText.replace(/\s+/g," ").trim().slice(-5000);
  }
  return context.slice(-5000);
}

function generateSuggestions() {
  if (!panel) return;
  const loading = panel.querySelector(".phrasecraft-loading");
  if (loading) loading.style.display = "block";
  let list = panel.querySelector(".phrasecraft-list");
  if (list) list.remove();
  chrome.runtime.sendMessage({
    type:"generate",
    payload:{text:getFieldValue(activeField),context:extractContext(),tone}
  }, response => {
    if (!chrome.runtime.lastError && response && !response.error) {
      renderSuggestions(response.suggestions || []);
    } else {
      renderError(chrome.runtime.lastError?.message || response?.error || "Could not generate suggestions.");
    }
  });
}

function renderSuggestions(suggestions) {
  if (!panel) return;
  panel.querySelector(".phrasecraft-loading")?.remove();
  const list = document.createElement("div");
  list.className = "phrasecraft-list";
  suggestions.forEach(text => {
    const card = document.createElement("div");
    card.className = "phrasecraft-card";
    const copy = document.createElement("p");
    copy.textContent = text;
    const insert = document.createElement("button");
    insert.type = "button";
    insert.textContent = "↖";
    insert.title = "Insert into text field";
    insert.addEventListener("mousedown", event => event.preventDefault());
    insert.addEventListener("click", () => {
      setFieldValue(activeField, text);
      closePanel();
    });
    card.append(copy, insert);
    list.appendChild(card);
  });
  panel.appendChild(list);
  positionPanel();
}

function renderError(message) {
  if (!panel) return;
  panel.querySelector(".phrasecraft-loading")?.remove();
  const error = document.createElement("div");
  error.className = "phrasecraft-error";
  error.textContent = message;
  panel.appendChild(error);
  positionPanel();
}
