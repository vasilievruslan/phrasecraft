# Phrasecraft

A browser assistant for rewriting English text, translating Ukrainian text into natural English, and suggesting contextual replies in Slack and other web messengers.

## Features

- Natural phrase rewriting
- Ukrainian to English translation
- Friendly, warm, and professional tones
- Context-aware reply suggestions
- One-click insertion into text fields
- Chrome, Edge, and Chromium browser extension
- Google Gemini support with `gemini-2.5-flash`
- Local smart fallback without an API key

## Run the web app

```bash
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173`.

## Install the extension

1. Open `chrome://extensions` or `edge://extensions`.
2. Enable **Developer mode**.
3. Select **Load unpacked**.
4. Choose the `extension` directory.
5. Open the extension settings and add a Gemini API key.

## Privacy

Conversation context is collected only on the active page. Text is sent to Gemini only when an API key is configured and suggestions are requested.
