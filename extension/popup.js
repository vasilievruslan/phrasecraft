chrome.storage.sync.get(["apiKey","enabled"], data => {
  document.querySelector("#status").textContent = data.apiKey ? "Gemini connected" : "Using smart fallback";
  document.querySelector("#pause").textContent = data.enabled === false ? "Resume Phrasecraft" : "Pause on this page";
});
document.querySelector("#options").onclick = () => chrome.runtime.openOptionsPage();
document.querySelector("#pause").onclick = async () => {
  const data = await chrome.storage.sync.get("enabled");
  await chrome.storage.sync.set({enabled:data.enabled === false});
  location.reload();
};
