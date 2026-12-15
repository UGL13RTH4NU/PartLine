# PartLine Privacy Notice

**Last updated: December 15, 2026**

PartLine is a free, browser-based message splitter developed and maintained by Scott Boger. This notice describes the current official deployment at https://ugl13rth4nu.github.io/PartLine/.

## Message processing

PartLine processes your messages locally in your web browser. The application does not intentionally transmit message content to a remote server, use an AI service to split messages, or require an account. PartLine does not include its own analytics or advertising trackers in the current version.

## Local storage

To restore your workspace when you return, PartLine saves the following in your browser's LocalStorage under the key `partline_workspace_v1`:

- Draft text in single-message mode.
- Individual titles and message items in multiple-item mode.
- Configuration settings, selected composition mode, and generated-label language preference.
- Interface-language preference (automatic browser detection or manual selection).
- Copied or manually marked-as-sent message text and tracking information.

This information remains in your browser profile until overwritten or cleared. PartLine does not encrypt this stored information. Other scripts running under the same website origin may be able to access it. Avoid entering sensitive information on shared or untrusted devices.

To remove saved information, close any open PartLine tabs and clear the site's stored data through your browser settings. Clearing all site data for `ugl13rth4nu.github.io` may also remove data belonging to other applications hosted on that origin. Advanced users can instead delete only the `partline_workspace_v1` LocalStorage entry using their browser's developer tools while ensuring the app does not write it back.

The application's Clear button clears the active composition mode; it is not a complete deletion of all saved workspace data.

## Clipboard

PartLine can read or write clipboard contents when you use its paste or copy controls, subject to browser permissions. Copied content can remain in your operating system's clipboard or clipboard history after you leave PartLine. PartLine does not send messages to other applications on your behalf.

## Third-party services

- **GitHub Pages:** Hosts the application. GitHub may process visitor information, including IP addresses logged for security. See [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) and the [GitHub General Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
- **Google Fonts:** The application requests fonts from Google. These requests may disclose network and browser information to Google, such as your IP address. See the [Google Privacy Policy](https://policies.google.com/privacy).
- **External links:** PartLine links to documentation and other websites. Those sites have their own privacy practices.

These third-party requests are separate from PartLine's local message processing.

## Feedback and contact

Questions or feedback may be submitted through [PartLine's GitHub Issues](https://github.com/UGL13RTH4NU/PartLine/issues). Issues are public; do not include private messages, credentials or other sensitive information.

## Changes to this notice

This notice may be updated when PartLine's functionality, hosting or data-handling practices change. It applies to the official deployment identified above, not to independently hosted copies or modified versions.
