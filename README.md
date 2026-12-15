# PartLine — Smart Message Splitter

[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Split long messages into ordered, character-limited parts — directly in your browser.**

[**Launch PartLine**](https://ugl13rth4nu.github.io/PartLine/)

## About

PartLine was created to solve a practical problem: long messages often exceed the character limits imposed by gaming chats, messaging applications and social media platforms. When multiple messages arrive out of order, the recipient may struggle to reconstruct the original message.

PartLine divides text into labeled sections, includes optional continuation markers and helps users track which sections have been copied or marked as sent. It is free to use and requires no account, installation, AI subscription or API key.

## Features

- Single-message and multiple-item composition modes.
- Adjustable character limit, defaulting to 2,000, with quick presets and custom entry.
- Automatic part numbering, customizable labels and optional topic tags.
- Optional continuation and end-of-message footers, included in the character budget.
- Configurable split boundaries, including paragraph, sentence, word and strict splitting.
- Options for keeping individual items together and formatting item separators.
- Live character counts, message previews and copy-progress tracking.
- Interactive character-limit reference for common messaging and social media platforms, with source links.
- Multilingual interface and generated message labels across 13 languages, with automatic browser-language detection, manual language selection, and Arabic right-to-left (RTL) support.
- Automatic browser-local workspace persistence.
- Responsive browser-based interface.

## Multilingual support

PartLine includes static, client-side localization resources for 13 languages — requiring no runtime translation services, AI calls, accounts, or external language requests:

English (`en`), Español (`es`), Português (Brasil) (`pt-BR`), Français (`fr`), Deutsch (`de`), Русский (`ru`), Türkçe (`tr`), العربية (`ar`, RTL), 简体中文 (`zh-Hans`), 繁體中文 (`zh-Hant`), 日本語 (`ja`), 한국어 (`ko`), and Bahasa Indonesia (`id`).

- **Automatic browser-language detection:** New users default to automatic detection using standard `navigator.languages` / `navigator.language` preferences with English fallback.
- **Manual language selection:** Switch interface languages at any time from the header language selector without losing drafts or settings.
- **Independent generated-label language:** Choose whether generated part headers and continuation footers follow the interface language or use any supported language independently. User message content is never translated.

For architecture details, storage behavior, known language limitations, and instructions on adding or improving translations, see [LOCALIZATION.md](LOCALIZATION.md).

> **Translation quality notice:** Non-English translations are AI-assisted translations created during development and have not yet undergone formal native-speaker review. Native-speaker corrections and feedback are welcome via [GitHub Issues](https://github.com/UGL13RTH4NU/PartLine/issues) or pull requests.

## How to use

1. Open [PartLine](https://ugl13rth4nu.github.io/PartLine/).
2. Paste a long message or compose a collection of individual items.
3. Select a character limit and configure the desired labels and continuation markers.
4. Review the generated message parts and their character counts.
5. Copy each part and paste it into the destination application.
6. Use the copied/sent indicators to track your progress. PartLine does not send messages or confirm their delivery.

The character-limit reference near the bottom of the page provides selectable limits and links to supporting documentation.

## Privacy

Message splitting takes place locally in your browser. PartLine does not send your draft messages to an AI service or application backend. Drafts, settings, language preferences and copied/sent tracking are saved in browser LocalStorage. GitHub Pages hosts the application, and Google Fonts supplies its typefaces.

For details about local storage, third-party services and removing saved data, see the [Privacy Notice](PRIVACY.md).

## Character-counting limitations

PartLine measures text using JavaScript UTF-16 code units and attempts to avoid splitting complex Unicode characters where browser support allows. Some messaging platforms count emojis, URLs, bytes or other characters differently. Platform limits may also vary by account, subscription, server or message type. The reference is informational, not a guarantee of compatibility with every platform.

## Technology

PartLine is built with React, TypeScript, Vite, Tailwind CSS and Lucide React. It is a client-side application deployed to GitHub Pages using GitHub Actions. The project was developed with assistance from Google AI Studio and ChatGPT.

### Run locally

Prerequisites: Git and Node.js 24 with npm (matching the current deployment workflow).

```bash
git clone https://github.com/UGL13RTH4NU/PartLine.git
cd PartLine
npm install
npm test
npm run dev
```

Open the URL printed by Vite. No Gemini API key is needed for PartLine's current functionality.

### Production build

```bash
npm run build
npm run preview
```

The production build is generated in `dist/`. GitHub Actions automatically builds and deploys updates pushed to `main`. The Vite base path is configured for `/PartLine/`.

## Feedback and contributions

Suggestions, bug reports and contributions are welcome through [GitHub Issues](https://github.com/UGL13RTH4NU/PartLine/issues) and pull requests. Please use fictional or redacted sample messages when reporting bugs. Do not include private messages, credentials or other sensitive information in public issues.

## License and attribution

Copyright © 2026 Scott Boger.

PartLine is distributed under the [MIT License](LICENSE). Third-party libraries and assets remain subject to their respective licenses.

Developed and maintained by Scott Boger.

[Source code](https://github.com/UGL13RTH4NU/PartLine) · [Launch PartLine](https://ugl13rth4nu.github.io/PartLine/)
