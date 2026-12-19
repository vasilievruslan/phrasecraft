chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "generate") return;
  generate(message.payload).then(sendResponse, error => sendResponse({error:error.message}));
  return true;
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "toggle-phrasecraft" && tab?.id) {
    chrome.tabs.sendMessage(tab.id, {type:"toggle"});
  }
});

async function generate({text, context, tone}) {
  const settings = await chrome.storage.sync.get(["providerUrl","apiKey","model","enabled"]);
  if (settings.enabled === false) throw new Error("Phrasecraft is paused.");

  if (!settings.apiKey) return {suggestions: heuristic(text, context, tone), local:true};

  if (settings.providerUrl?.includes("generativelanguage.googleapis.com") || (!settings.providerUrl && settings.apiKey)) {
    return generateWithGemini({text, context, tone}, settings);
  }

  const url = settings.providerUrl || "https://api.openai.com/v1/chat/completions";
  const response = await fetch(url, {
    method:"POST",
    headers:{
      "Content-Type":"application/json",
      "Authorization":`Bearer ${settings.apiKey}`
    },
    body:JSON.stringify({
      model:settings.model || "gpt-4o-mini",
      temperature:0.7,
      messages:[
        {role:"system",content:"You help draft natural, warm, professional replies. Preserve meaning and names. Output only valid JSON: {\"suggestions\":[\"...\",\"...\",\"...\"]}. If the draft is Ukrainian, translate it into natural English. Otherwise paraphrase or answer the conversation context."},
        {role:"user",content:JSON.stringify({draft:text,conversationContext:context,tone})}
      ]
    })
  });
  if (!response.ok) throw new Error(`Provider returned ${response.status}`);
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";
  try {
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed.suggestions) && parsed.suggestions.length) return {suggestions:parsed.suggestions.slice(0,3)};
  } catch (_) {}
  throw new Error("The provider returned an unexpected response.");
}

async function generateWithGemini({text, context, tone}, settings) {
  const model = settings.model || "gemini-2.5-flash";
  const baseUrl = settings.providerUrl || "https://generativelanguage.googleapis.com/v1beta";
  const endpoint = baseUrl.includes(":generateContent")
    ? `${baseUrl}?key=${encodeURIComponent(settings.apiKey)}`
    : `${baseUrl.replace(/\/$/, "")}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey)}`;

  const response = await fetch(endpoint, {
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({
      generationConfig:{
        temperature:0.7,
        responseMimeType:"application/json"
      },
      contents:[{
        role:"user",
        parts:[{
          text:`You help draft natural, warm, professional replies. Preserve meaning and names. Output only valid JSON: {"suggestions":["...","...","..."]}. If the draft is Ukrainian, translate it into natural English. Otherwise paraphrase or answer the conversation context.\n\nDraft: ${text}\n\nConversation context:\n${context}\n\nTone: ${tone}`
        }]
      }]
    })
  });
  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);
  const data = await response.json();
  const content = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("") || "";
  try {
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed.suggestions) && parsed.suggestions.length) {
      return {suggestions:parsed.suggestions.slice(0,3)};
    }
  } catch (_) {}
  throw new Error("Gemini returned an unexpected response.");
}

function heuristic(text, context, tone) {
  const draft = text.trim();
  const isUkrainian = /[А-ЯІЇЄҐа-яіїєґ]/.test(draft);
  if (draft) {
    if (isUkrainian) {
      return [
        `Hi — ${draft.replace(/Привіт[,! ]*/i,"").replace(/будь ласка\s*/i,"").replace(/можеш\s*/i,"could you ").trim()}`,
        `Hi! Thanks for reaching out. ${draft.replace(/Привіт[,! ]*/i,"")}`,
        `Hey — just wanted to check in: ${draft.replace(/Привіт[,! ]*/i,"")}`
      ];
    }
    return [
      draft.replace(/\b(I wanted to touch base regarding)\b/gi,"I wanted to check in about").replace(/\band discuss whether\b/gi,"and see").replace(/\butilize\b/gi,"use"),
      draft.replace(/\bplease be so kind as to\b/gi,"could you").replace(/\bregarding\b/gi,"about"),
      draft.replace(/\bI would like to\b/gi,"I’d like to").replace(/\bin order to\b/gi,"to")
    ].map(value => value.trim()).filter(Boolean);
  }
  if (/thanks|thank you/i.test(context)) {
    return ["You’re very welcome — happy to help!","Thanks so much! Glad we could sort it out.","Happy to help. Let me know if anything else comes up."];
  }
  if (/deadline|timeline|by |when|schedule/i.test(context)) {
    return ["Thanks for the update — I’ll take a look and get back to you shortly.","Could you share a little more detail on the timing?","That works for me. I’ll update the timeline and keep everyone posted."];
  }
  return ["Sounds good — thanks for the update!","Got it, thanks. I’ll take it from here.","Could you let me know when would be a good time?"];
}
