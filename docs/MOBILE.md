# GhostCoder on Android and iPhone

GhostCoder runs on phones as a local app: lessons, the code lab (JavaScript, TypeScript, Python, SQL,
HTML/CSS), visual labs, flashcards, cheat sheets, Docs Vault, Developer Utilities, Network Simulator,
the code editor and Ghost Mentor all work **offline on the phone**.

Download the files from the latest release: **https://github.com/knownns/codeverse/releases/latest**

| File | For |
|---|---|
| `GhostCoder_<version>_android.apk` | Android 7.0 or newer (ARM64, ARMv7, x86_64) |
| `GhostCoder_<version>_ios_unsigned.ipa` | iPhone / iPad, iOS 14 or newer, installed with Sideloadly or AltStore |

---

## Android (APK)

1. Open the release page on the phone and download `GhostCoder_<version>_android.apk`.
2. Open the downloaded file. Android asks to allow installs from this source
   (Chrome / Files → **Allow from this source**). Allow it, go back, tap **Install**.
3. If Play Protect shows "Unknown app", tap **More details → Install anyway**
   (the app is not from the Play Store, so Google has not scanned it).
4. Open **GhostCoder** from the home screen.

**Updating:** install the new APK over the old one. If Android says *"App not installed – package
conflicts"*, the new APK was signed with a different key (see "Stable signing" below): uninstall the
old version first — this also removes the app's data on the phone.

### Stable signing (for maintainers)
Without secrets each build is signed with a one-off key. For updates that install over each other,
create one key and add it to the repository secrets:
```bash
keytool -genkeypair -v -keystore ghostcoder.jks -alias ghostcoder -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 ghostcoder.jks   # → secret ANDROID_KEYSTORE_B64
# the password you chose      → secret ANDROID_KEYSTORE_PASSWORD
```
(GitHub → repository → Settings → Secrets and variables → Actions → New repository secret.)

---

## iPhone / iPad (IPA with Sideloadly)

Apple only lets signed apps run. The IPA is **unsigned**; Sideloadly signs it with **your own Apple ID**
on your computer and installs it. A free Apple ID is enough.

### Once
1. On a Windows PC install **iTunes** and **iCloud** from apple.com (not the Microsoft Store versions),
   and **Sideloadly** from https://sideloadly.io.
2. Connect the iPhone with a USB cable, unlock it and tap **Trust this computer**.
3. iOS 16+: Settings → Privacy & Security → **Developer Mode** → on (the phone restarts).

### Install
1. Download `GhostCoder_<version>_ios_unsigned.ipa` from the release page to the PC.
2. Start Sideloadly, drag the IPA into the window, choose your iPhone, type your **Apple ID** e-mail.
3. Press **Start** and enter the Apple ID password when asked (it goes to Apple only).
   With two-factor authentication, enter the code shown on your iPhone.
4. On the iPhone: Settings → General → **VPN & Device Management** → your Apple ID → **Trust**.
5. Open **GhostCoder**.

### Limits of a free Apple ID
- The app works for **7 days**, then must be signed again: open Sideloadly and press Start with the
  same IPA (your data stays). Sideloadly can refresh it automatically over Wi-Fi
  (*Automatic refresh* option) while the PC is on.
- At most **3** sideloaded apps at the same time.
- With a paid Apple Developer account (99 USD/year) the signature lasts one year.

**AltStore / SideStore** work the same way: add the IPA in "My Apps" → "+".

---

## What is different on a phone

| Works on the phone | Desktop only |
|---|---|
| Lessons, code lab, visual labs, flashcards, cheat sheets | Embedded terminal (PowerShell, CMD, WSL) |
| Code editor with Quick Open, commands, outline, formatting | Build / Project Factory runs, Git panel |
| Projects and templates in the app's own storage | Opening any folder of the computer |
| Docs Vault, notes, utilities, Network Simulator, themes | Developer Tools, AI Control Center detection |
| Ghost Mentor and Ghost Agents (see below) | Mini HUD, tray icon, Ctrl+Shift+G |

### AI on the phone
Ollama does not run on phones. Two options:
- **Your PC's Ollama over Wi-Fi:** on the PC set the environment variable `OLLAMA_HOST=0.0.0.0`
  and restart Ollama; in GhostCoder on the phone choose Ghost Mentor → settings →
  *OpenAI-compatible server* with the address `http://<PC-IP>:11434/v1` and the model name.
- **An API key** (OpenAI, Anthropic, Gemini). On iPhone the key is kept in the iOS Keychain; on
  Android in GhostCoder's private app storage.

### Your data
Everything stays on the phone, in GhostCoder's private storage. Uninstalling the app removes it.
