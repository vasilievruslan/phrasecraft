chrome.storage.sync.get(["providerUrl","apiKey","model"], data=>{
  document.querySelector("#providerUrl").value=data.providerUrl||"https://generativelanguage.googleapis.com/v1beta";
  document.querySelector("#apiKey").value=data.apiKey||"";
  document.querySelector("#model").value=data.model||"gemini-2.5-flash";
});
document.querySelector("#save").onclick=async()=>{
  await chrome.storage.sync.set({
    providerUrl:document.querySelector("#providerUrl").value.trim(),
    apiKey:document.querySelector("#apiKey").value.trim(),
    model:document.querySelector("#model").value.trim()
  });
  document.querySelector("#saved").textContent="Saved";
};
