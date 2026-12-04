# StarStack CLI & Unified API Guide for AI Agents

This document is the canonical quick-start manual for AI coding agents (Cursor, Claude Code, Codex, Antigravity, etc.) to connect a user's project to **StarStack** using a single API Key (`sk-ss-...`).

## 1. Prerequisites

Ask the user for (or read from their prompt / environment):
- `STARSTACK_URL` (default: `https://starstack.run`)
- `STARSTACK_API_KEY` (starts with `sk-ss-...`)

## 2. Install StarStack CLI

### Windows (PowerShell)
```powershell
Invoke-WebRequest "$env:STARSTACK_URL/dl/starstack-cli-windows-amd64.exe" -OutFile starstack.exe
```

### Linux / macOS
```bash
# Linux amd64 (use darwin-arm64 on Apple Silicon, darwin-amd64 on Intel Mac)
curl -fsSL "$STARSTACK_URL/dl/starstack-cli-linux-amd64" -o starstack && chmod +x starstack
```

*(Fallback: build from source with `go build -o starstack ./cmd/cli` from `https://github.com/ZJDqtjs/StarStack`.)*

## 3. Configure Once

```bash
starstack config --url "$STARSTACK_URL" --key "$STARSTACK_API_KEY"
starstack me
```

## 4. Common Operations

### AI Chat (OpenAI-compatible `/v1/chat/completions`)
```bash
starstack chat "Write a multi-stage Dockerfile for Go"
```

### Remote Build & Packaging
Auto-detects Go, Node, Rust, Maven, .NET, CMake, and Android projects, packs the directory, compiles on remote nodes, and downloads `result.zip`:
```bash
starstack build . --wait --download result.zip
starstack build . --os linux --arch amd64 --cmd "go build -o out/app ./..." --wait --download result.zip
```

### Video Transcode & Blender Render
```bash
starstack render demo.mp4 --height 720 --wait --download out-720p.mp4
starstack render scene.blend --kind blender --from 1 --to 60 --wait --download render.mp4
```

### Job Status & Artifact Download
```bash
starstack jobs
starstack download <JOB_ID> -o result.zip
```

## 5. OpenAI SDK Drop-in

Any OpenAI-compatible client works out of the box:
- `base_url`: `<STARSTACK_URL>/v1`
- `api_key`: `<STARSTACK_API_KEY>`

## 6. Security Notes

- `sk-ss-...` project keys can only call `/v1/*`, `/api/jobs*`, `/api/estimate`, `/api/me`, `/api/models/catalog`, and `/download/*`.
- They cannot change passwords, mint new keys, or recharge credits.
- Never commit `STARSTACK_API_KEY` to git; prefer environment variables or `~/.starstack/config.json`.
