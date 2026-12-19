# Phrasecraft browser extension

## Install in Chrome or Edge

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Choose **Load unpacked**.
4. Select the `extension` directory.
5. Open Slack or another website, focus a text field, and use the `P` button or `Command+Shift+P` / `Ctrl+Shift+P`.

Without an API key, Phrasecraft uses a local smart fallback. For contextual AI replies, open extension settings and add a Gemini API key. The default model is `gemini-2.5-flash`.

Conversation context is collected only on the page you are using. Context is sent to the configured provider only when you request suggestions with an API key; local fallback does not send text externally.
