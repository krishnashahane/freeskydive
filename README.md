<p align="center">
  <a href="https://freeskydive.vercel.app"><img src="assets/freeskydive-hero.jpg" alt="FreeSkydive: Talk. It clicks." width="100%"></a>
</p>

<h3 align="center">Talk to your computer. It sees the screen and does the clicking.</h3>

<p align="center">
  <a href="https://freeskydive.vercel.app"><b>Website</b></a> ·
  <a href="#install"><b>Install</b></a> ·
  <a href="docs/GUIDE.md"><b>Guide</b></a> ·
  <a href="SECURITY.md"><b>Security</b></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3b6cf6" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/macOS-14%2B%20Apple%20silicon-111" alt="macOS 14 or later, Apple silicon">
  <img src="https://img.shields.io/badge/Windows%20%26%20Linux-preview-7c4dff" alt="Windows and Linux in preview">
  <img src="https://img.shields.io/badge/telemetry-none-22c55e" alt="No telemetry">
</p>

---

**FreeSkydive** is a free, open-source voice and screen agent. Hold a key, say what you want ("reply to Grace that Friday works", "move my screenshots into a folder"), and it watches your screen and clicks, types and scrolls in your real apps. It starts acting while you are still talking, asks before anything you cannot undo, and stops the moment you press <kbd>Esc</kbd> twice.

Bring any model: OpenAI, Anthropic, Google Gemini, OpenRouter, DeepSeek, or one running on your own machine with Ollama, LM Studio or vLLM. No account, no subscription, no telemetry.

## Why FreeSkydive

| | |
|---|---|
| 🎙️ **Talk, it clicks** | Push to talk (<kbd>⌃</kbd> <kbd>Space</kbd>) from any app. Commands run line by line as the model writes them, so the first click lands before the plan is finished. |
| 🧠 **Any model, your choice** | One `vendor:model` string. Hosted or fully local. On first launch it picks the best model that passed every safety check in the public [benchmark](BENCHMARKS.md). |
| 🫥 **Background mode** | Acts inside an app through Accessibility while your pointer stays put, so you keep working. |
| 🛡️ **Safety in code, not in the prompt** | Sending, deleting, buying, paying and passwords always ask first, enforced on your computer. Quitting apps and closing windows always ask. <kbd>Esc</kbd> twice stops everything. |
| 🔒 **Private by design** | Keys in your login Keychain. Password fields are never read. Private mode captures one app only. With a local model, nothing leaves your machine. |
| 🧭 **Guide mode** | Ask "how do I…?" and it points, circles and draws arrows on screen, and never clicks. |
| 🔌 **Other agents can drive it** | A built-in MCP server lets coding agents watch the screen and run tasks through the same safety gate. |
| ⚡ **Instant commands** | "Scroll down", "next tab", "zoom in" run in about a millisecond with no model call. |

## Install

### Mac (macOS 14+, Apple silicon)

<a href="https://github.com/krishnashahane/freeskydive/releases/latest/download/FreeSkydive-macOS.dmg"><img src="https://img.shields.io/badge/Download-FreeSkydive%20for%20macOS-111?style=for-the-badge&logo=apple" alt="Download FreeSkydive for macOS"></a>

Or in one line, which verifies the download against the release's `SHA256SUMS` before installing anything (no `sudo`):

```bash
curl -fsSL https://freeskydive.vercel.app/install.sh | sh
```

The app is not signed with an Apple Developer ID yet. If you install the DMG by hand, open it once, then click **Open Anyway** in System Settings › Privacy & Security. The one-line installer handles this for you after the checksum passes.

### Build from source

Needs the Command Line Tools (`xcode-select --install`, no Xcode) and Python 3.11+ or [uv](https://docs.astral.sh/uv/).

```bash
git clone https://github.com/krishnashahane/freeskydive && cd freeskydive
make app                      # Python brain in .venv + FreeSkydive.app, one command
open app/build/FreeSkydive.app
```

### Try it with no key and no network

```bash
make demo                     # scripted dry run: no model, no key, nothing leaves your computer
make doctor                   # what is missing, and how to fix it, in plain words
```

In the app, **See it work first** runs a safe dry run before any setup, and the **Demo** model needs no key.

### Windows and Linux (preview)

The Windows client and the Linux client live in [`clients/`](clients/README.md) and build from source. See [the guide](docs/GUIDE.md) for details.

## How it works

```mermaid
flowchart LR
    S[Screen stream<br/>only changed frames] --> P
    V[Your voice<br/>partial transcripts] --> D
    D{Fast decision model<br/>for me? done? risky?} --> P
    P[Planner model<br/>one command per line] -->|each line as it is written| G
    D --> G
    G[Safety gate<br/>rules · risk · confirmation] --> E[Executor<br/>mouse and keyboard]
    E --> M[Your computer]
    M -->|fresh frames| S
    U[You: Esc twice,<br/>mouse or keyboard] -.->|stop or pause| E
```

1. **You talk.** Hold the shortcut and speak, or type in the menu bar.
2. **It sees.** Only frames that changed go to the model you picked, downscaled and timestamped.
3. **It acts.** The planner writes commands like `click`, `type`, `press`, `scroll`, and each one passes the safety gate before it runs.
4. **You stay in charge.** Risky steps show a countdown with Cancel. Touch the mouse in Drive mode and it stops. <kbd>Esc</kbd> twice stops everything.

## Four modes

| Mode | What it does | Your pointer |
|---|---|---|
| **Dry-run** | Plans and shows where it would act. Posts nothing. | untouched |
| **Background** (default) | Acts inside the target app through Accessibility. | never moves |
| **Drive** | Real mouse and keyboard, like a person. Opt-in in Settings. | moves; you take over by moving it |
| **Guide** | Explains, points, circles and draws. Refuses every acting command. | never moves |

## Use any model

```bash
freeskydive run --dry-run --text "search for Jev in the browser" \
  --provider openrouter:google/gemini-3.1-flash-lite --decider local
```

| Provider string | Uses |
|---|---|
| `openai:<model>` · `openai-realtime:<model>` | OpenAI, streamed or realtime |
| `anthropic:<model>` | Anthropic Messages API |
| `gemini:<model>` · `gemini-live:<model>` · `gemini-computer-use:<model>` | Google Gemini |
| `openrouter:<model id>` | any model on OpenRouter |
| `deepseek:<model>` | DeepSeek |
| `ollama:<model>` · `lmstudio:<model>` · `vllm:<model>` · `openai-compatible:<model>` | local or self-hosted, no key needed |
| `chatgpt:` | your ChatGPT plan through the Codex CLI, no API key |

Keys are read from the environment at call time (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, …) and never written to disk. See [`.env.example`](.env.example).

## What leaves your computer

Only what the model you picked needs, and only to that provider:

- **Screen frames**: JPEG, long edge at most 1280 px, while it runs. Private mode captures one app only.
- **Your voice**: only while you hold the talk shortcut (or while Live mode is on), to the speech-to-text you picked. On-device speech models are available and keep audio on your Mac.
- **Accessibility text** of the target app (button and field names). Password fields are never read.

**Never sent:** telemetry (there is none), your keys (except to the provider they belong to), password values. Want nothing to leave at all? Use a local planner, `--decider local`, on-device speech or typed requests, and leave Live off. More in the [guide](docs/GUIDE.md#what-leaves-your-computer).

## Security

- The local brain listens on `127.0.0.1` only. `freeskydive serve` **refuses a network address** unless an owner token is set or you pass `--allow-remote` explicitly.
- The app proves itself to the brain with an HMAC challenge over a per-run secret; the token never crosses the socket. Browser origins are rejected.
- The MCP HTTP server binds to `127.0.0.1` and requires a 32+ character bearer token, checked in constant time.
- Every dependency is pinned exactly and audited with `pip-audit` and `cargo-deny`; release downloads are verified by SHA-256 before anything is installed.
- Provider errors that echo a key back are scrubbed before they are shown or logged.

Found a vulnerability? Please report it privately, see [SECURITY.md](SECURITY.md).

## Development

```bash
make test        # Python tests, then Swift tests (all offline: no network, no real input)
make ci          # the full gate: lint, schema, tests with coverage, Rust, Swift, security
```

The brain is Python (`src/`), the Mac app is Swift (`app/`), and the Windows and Linux clients are Rust (`clients/`). [CONTRIBUTING.md](CONTRIBUTING.md) explains the setup and the rules that keep this safe to run on people's machines. The complete reference (command line, Mac app, Live mode, MCP, command grammar, latency numbers) is in [docs/GUIDE.md](docs/GUIDE.md).

## FAQ

**Is it really free?** Yes. MIT licensed. You pay only for the model API you use, or nothing with a local model.

**Do I need an API key?** No. Try the **Demo** model (scripted, offline) or a local model through Ollama.

**Will it take over my mouse?** Only in Drive mode, which you enable yourself. Background mode leaves your pointer alone.

**Will it send or buy something without asking?** No. Sends, deletes, purchases, payments and credentials always wait for you, enforced in code on your computer.

**Intel Mac?** Not supported. The DMG is built for Apple silicon.

## License

[MIT](LICENSE). Not affiliated with OpenAI.
