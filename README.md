# Claude Code Manager (ccm)

A command-line tool to easily switch between different AI providers for Claude Code by managing the `~/.claude/settings.json` configuration.

## Features

- Switch between multiple AI providers with a single command
- Support for both direct provider APIs and PPINFRA proxy
- Automatic environment variable management
- Secure token handling with masked output
- Easy configuration through JSON file

## Installation

### Local Development

```bash
# Clone the repository
git clone <your-repo-url>
cd claude-code-manager

# Install dependencies
npm install

# Build the project
npm run build

# Link globally to use 'ccm' command
npm link
```

### Global Installation (After Publishing)

```bash
npm install -g claude-code-manager
```

## Configuration

The tool supports two ways to configure API tokens (in priority order):

### 1. Environment Variables (Recommended)

Set environment variables before running the command:

```bash
# Export variables in your shell
export DEEPSEEK_AUTH_TOKEN="your_actual_deepseek_api_token"
export KIMI_AUTH_TOKEN="your_actual_kimi_api_token"
export GLM_AUTH_TOKEN="your_actual_glm_api_token"

# Then run ccm
ccm deepseek
```

Or set them inline:

```bash
DEEPSEEK_AUTH_TOKEN="your_token" ccm deepseek
```

### 2. Configuration File (Fallback)

If environment variables are not set, the tool falls back to `src/base.json`:

```json
{
  "DEEPSEEK": {
    "DEEPSEEK_AUTH_TOKEN": "your_actual_deepseek_api_token",
    ...
  },
  "KIMI": {
    "KIMI_AUTH_TOKEN": "your_actual_kimi_api_token",
    ...
  },
  ...
}
```

After updating the tokens in base.json, rebuild the project:

```bash
npm run build
```

**Priority:** Environment variables take precedence over base.json values.

## Usage

### Basic Commands

```bash
# Show help
ccm help

# Switch to a provider
ccm deepseek      # Switch to DeepSeek
ccm glm           # Switch to GLM-4.6
ccm kimi          # Switch to Kimi
ccm qwen          # Switch to Alibaba Qwen
ccm minimax       # Switch to MiniMax
ccm longcat       # Switch to LongCat

# Use PPINFRA proxy
ccm pp kimi       # Switch to PPINFRA Kimi
ccm pp deepseek   # Switch to PPINFRA DeepSeek
ccm pp glm        # Switch to PPINFRA GLM
ccm pp qwen       # Switch to PPINFRA Qwen
ccm pp minimax    # Switch to PPINFRA MiniMax

# Clear configuration
ccm clear         # Clear all environment variables

# Dynamic providers (any provider not in base.json)
ZAI_AUTH_TOKEN="your_token" ZAI_BASE_URL="https://api.z.ai/api/anthropic" ccm zai
```

### Dynamic Provider Support

You can use **any provider** not defined in base.json by setting environment variables:

```bash
# Minimum required variables
PROVIDER_AUTH_TOKEN="your_token" \
PROVIDER_BASE_URL="https://api.provider.com/anthropic" \
ccm provider

# With optional model configuration
PROVIDER_AUTH_TOKEN="your_token" \
PROVIDER_BASE_URL="https://api.provider.com/anthropic" \
PROVIDER_MODEL="model-name" \
PROVIDER_SMALL_FAST_MODEL="fast-model" \
ccm provider
```

**Example with ZAI:**
```bash
ZAI_AUTH_TOKEN="your_zai_token" \
ZAI_BASE_URL="https://api.z.ai/api/anthropic" \
ZAI_MODEL="claude-sonnet-4-5" \
ccm zai
```

This allows you to use any Anthropic-compatible API provider without modifying the code.

### Workflow Example

```bash
# Switch to DeepSeek provider
ccm deepseek

# Launch Claude Code
# Claude Code will now use DeepSeek API

# Switch to PPINFRA Kimi
ccm pp kimi

# Relaunch Claude Code
# Claude Code will now use PPINFRA with Kimi model

# Clear configuration when done
ccm clear
```

## Supported Providers

### Direct Provider APIs

| Provider | Command | Base URL | Default Model |
|----------|---------|----------|---------------|
| DeepSeek | `ccm deepseek` | https://api.deepseek.com/anthropic | deepseek-chat |
| Kimi | `ccm kimi` | https://api.moonshot.cn/anthropic | kimi-k2-turbo-preview |
| GLM | `ccm glm` | https://open.bigmodel.cn/api/anthropic | glm-4.6 |
| Qwen | `ccm qwen` | https://dashscope.aliyuncs.com/compatible-mode/anthropic | qwen3-max |
| MiniMax | `ccm minimax` | https://api.minimax.io/anthropic | MiniMax-M2 |
| LongCat | `ccm longcat` | https://api.longcat.chat/anthropic | LongCat-Flash-Thinking |

### PPINFRA Providers

All PPINFRA providers use `https://api.ppinfra.com/anthropic` as the base URL.

| Command | Model |
|---------|-------|
| `ccm pp deepseek` | deepseek/deepseek-v3.2-exp |
| `ccm pp kimi` | kimi-k2-turbo-preview |
| `ccm pp glm` | zai-org/glm-4.6 |
| `ccm pp qwen` | qwen3-next-80b-a3b-thinking |
| `ccm pp minimax` | minimax/minimax-m2 |

## How It Works

1. The tool reads provider configurations from `src/base.json`
2. When you run a command (e.g., `ccm deepseek`), it:
   - Reads the current `~/.claude/settings.json`
   - Converts provider-specific environment variables to Anthropic format:
     - `DEEPSEEK_AUTH_TOKEN` → `ANTHROPIC_AUTH_TOKEN`
     - `DEEPSEEK_BASE_URL` → `ANTHROPIC_BASE_URL`
     - `DEEPSEEK_MODEL` → `ANTHROPIC_MODEL`
     - `DEEPSEEK_SMALL_FAST_MODEL` → `ANTHROPIC_SMALL_FAST_MODEL`
   - Adds `API_TIMEOUT_MS` set to 3000000 (3000 seconds)
   - Writes the updated configuration back to `~/.claude/settings.json`
3. When you launch Claude Code, it reads these environment variables and uses the configured provider

## Environment Variables Set

Each provider configuration sets the following environment variables in `~/.claude/settings.json`:

```json
{
  "env": {
    "ANTHROPIC_AUTH_TOKEN": "your_api_key",
    "ANTHROPIC_BASE_URL": "https://api.provider.com/anthropic",
    "ANTHROPIC_MODEL": "model-name",
    "ANTHROPIC_SMALL_FAST_MODEL": "fast-model-name",
    "API_TIMEOUT_MS": "3000000"
  }
}
```

## Development

```bash
# Run in development mode
npm run dev help

# Build the project
npm run build

# Run built version
npm start help

# Test the built CLI
node dist/index.js help
```

## Project Structure

```
claude-code-manager/
├── src/
│   ├── index.ts        # Main CLI implementation
│   └── base.json       # Provider configurations
├── dist/               # Compiled JavaScript (generated)
├── docs/
│   ├── docs.md         # Implementation guide
│   └── sample.sh.txt   # Reference configuration
├── package.json
├── tsconfig.json
└── README.md
```

## Environment Variables Reference

The tool reads the following environment variables (provider-specific):

### Regular Providers
- `DEEPSEEK_AUTH_TOKEN`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`, `DEEPSEEK_SMALL_FAST_MODEL`
- `KIMI_AUTH_TOKEN`, `KIMI_BASE_URL`, `KIMI_MODEL`, `KIMI_SMALL_FAST_MODEL`
- `GLM_AUTH_TOKEN`, `GLM_BASE_URL`, `GLM_MODEL`, `GLM_SMALL_FAST_MODEL`
- `QWEN_AUTH_TOKEN`, `QWEN_BASE_URL`, `QWEN_MODEL`, `QWEN_SMALL_FAST_MODEL`
- `MINIMAX_AUTH_TOKEN`, `MINIMAX_BASE_URL`, `MINIMAX_MODEL`, `MINIMAX_SMALL_FAST_MODEL`
- `LONGCAT_AUTH_TOKEN`, `LONGCAT_BASE_URL`, `LONGCAT_MODEL`, `LONGCAT_SMALL_FAST_MODEL`

### PPINFRA Providers
- `PPINFRA_AUTH_TOKEN`, `PPINFRA_BASE_URL`
- `PPINFRA_DEEPSEEK_MODEL`, `PPINFRA_DEEPSEEK_SMALL_FAST_MODEL`
- `PPINFRA_KIMI_MODEL`, `PPINFRA_KIMI_SMALL_FAST_MODEL`
- `PPINFRA_GLM_MODEL`, `PPINFRA_GLM_SMALL_FAST_MODEL`
- `PPINFRA_QWEN_MODEL`, `PPINFRA_QWEN_SMALL_FAST_MODEL`
- `PPINFRA_MINIMAX_MODEL`, `PPINFRA_MINIMAX_SMALL_FAST_MODEL`

## Security

- API tokens can be stored in environment variables (recommended) or `src/base.json`
- Environment variables take priority over base.json for better security
- Token values are masked in console output (shows first 10 characters only)
- Configuration is stored locally in `~/.claude/settings.json`
- Add `src/base.json` to `.gitignore` to avoid committing secrets

## Troubleshooting

### Command not found: ccm

Run `npm link` again in the project directory.

### Settings not updating

1. Check if `~/.claude` directory exists
2. Verify you have write permissions to `~/.claude/settings.json`
3. Try running with `sudo` if on Linux/Mac

### Provider not working

1. Verify your API token is correctly set in `src/base.json`
2. Rebuild the project: `npm run build`
3. Check the base URL is correct for your provider
4. Ensure Claude Code is restarted after switching providers

## License

ISC

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
