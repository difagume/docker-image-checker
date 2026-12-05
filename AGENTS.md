<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md

This file provides guidance to Qoder (qoder.com) when working with code in this repository.

## Project Overview

This is a Next.js dashboard application for monitoring Docker containers and checking for image updates. The application connects to the local Docker daemon to list containers and images, and queries Docker Hub to determine if container images have updates available.

## Architecture

- **Frontend**: Next.js 16 with App Router
- **UI Components**: Custom UI components using Radix UI and Tailwind CSS
- **Backend**: Server Actions for Docker operations
- **Docker Integration**: Dockerode library for Docker daemon communication
- **Authentication**: Session-based authentication using htpasswd with iron-session
- **State Management**: React Server Components with server-side data fetching
- **Styling**: Tailwind CSS with custom configuration
- **Notification System**: Background scheduler using node-cron with support for Telegram, ntfy, and Discord notifications

### Key Components

1. **Main Dashboard** (`src/app/page.tsx`):
   - Displays list of Docker containers with status information
   - Shows update status for each container's image
   - Provides refresh functionality
   - Shows authentication logout button when auth is enabled
   - Internationalization support with language detection

2. **Docker Actions** (`src/actions/docker.ts`):
   - `getContainers()`: Lists all Docker containers
   - `getImages()`: Lists all Docker images
   - `checkImageUpdate()`: Checks Docker Hub for image updates
   - `checkDockerConnection()`: Verifies Docker connectivity
   - Handles GitHub Container Registry (GHCR) images with optional PAT support
   - Supports special registries like lscr.io and docker.hyperdx.io that proxy Docker Hub

3. **Docker Library** (`src/lib/docker.ts`):
   - Singleton Dockerode instance with platform-specific socket configuration
   - Handles both Windows (named pipe) and Unix (socket) Docker connections
   - Supports remote daemons via `DOCKER_HOST`: `tcp://` (plain), `https://`/TCP+TLS, `ssh://`, and `unix://`/`npipe://`
   - Delegates host/port/protocol/user parsing to docker-modem's native `DOCKER_HOST` handling and only supplements what it cannot resolve on its own (SSH private key/passphrase and inline TLS certificate content)
   - TLS via standard `DOCKER_TLS_VERIFY`/`DOCKER_CERT_PATH` or inline `DOCKER_TLS_CA`/`DOCKER_TLS_CERT`/`DOCKER_TLS_KEY`
   - SSH via `ssh://user@host` plus a private key from `DOCKER_SSH_KEY_FILE` (path) or `DOCKER_SSH_KEY` (content); uses `ssh2` (explicit dependency) and `docker system dial-stdio` on the remote host (Docker >= 18.09)
   - SSH is limited to the standard port 22 (custom SSH ports hit a docker-modem URL-building bug)
   - Key material accepts either a file path or inline env content (with `\n`-escaped newlines)
   - Uses global singleton pattern to prevent multiple connections in development mode

4. **Authentication System** (`src/actions/auth.ts`, `src/lib/htpasswd.ts`):
   - Session-based authentication using htpasswd format
   - HTTP-only cookies for secure session management via iron-session
   - Supports MD5 (APR1), Bcrypt, and SHA1 hash formats
   - Optional authentication (disabled if AUTH_HTPASSWD is not set)
   - Includes login page at `/login` and logout functionality

5. **Authentication API** (`src/app/api/htpasswd-hash/route.ts`):
   - Provides API endpoint to generate htpasswd hashes
   - Supports Bcrypt (default), APR1 (MD5), and SHA1 formats
   - POST endpoint to generate hashes, GET for documentation
   - Supports custom salt for APR1 and custom rounds for Bcrypt

6. **Secure Proxy** (`src/proxy.ts`):
   - Middleware to protect routes when authentication is enabled
   - Redirects unauthenticated users to login page
   - Handles authentication state

7. **Notification System** (`src/lib/notifications/`):
   - Background scheduler using node-cron for update checks
   - Supports Telegram, ntfy, and Discord notifications
   - Deduplication to avoid repeated notifications for same updates
   - Internationalization support (EN, ES, PT)
   - Persistent state in `data/dashboard-state.json`
   - Integration with dashboard "hide notifications" feature
   - Initialized in `src/instrumentation.ts`

8. **Health Check API** (`src/app/api/health/route.ts`):
   - Detailed health endpoint at `/api/health` for monitoring tools
   - Returns JSON status of application and Docker connection
   - Designed for use with Uptime Kuma and similar monitoring tools

9. **Policy Engine** (`src/lib/policies/`):
   - Semantic versioning comparison logic
   - Update policy evaluation (major, minor, patch version handling)
   - Version prioritization (stable over release candidates/beta)

10. **Internationalization** (`src/lib/i18n/`):
    - Multi-language support (English, Spanish, Portuguese)
    - Language detection from browser or environment
    - Dictionary-based translation system

11. **Cache Components** (`src/lib/docker-inventory.ts`, `src/lib/registry-updates.ts`):
    - `cacheComponents: true` with `'use cache'` scopes
    - Tags and cacheLife profiles centralized in `src/lib/cache-tags.ts`
    - Manual refresh revalidates tags via `updateTag` (`src/components/dashboard-gate.tsx`)
    - The notification scheduler keeps the raw readers path (it runs outside the request context); request-context routes such as `/api/notifications/test` use the cached wrappers

## Development Commands

This project uses **Bun** (>= 1.4.0) as its package manager (`bun.lock` is the source of truth).

### Installing Dependencies
```bash
bun install
```

### Starting the Development Server
```bash
# Runtime Bun (default; .env passed explicitly via --env-file)
bun run dev

# Runtime Node (fallback)
bun run dev:node
```

### Building the Application
```bash
bun run build
```

### Starting the Production Server
```bash
bun run start
```

### Running Tests
```bash
bun run test
```

### Code Formatting and Linting
This project uses Biome for code formatting and linting:

```bash
# Format code
bunx biome format --write .

# Lint code
bunx biome lint .

# Format and lint together
bunx biome check --apply .
```

### Testing
This project uses Vitest for unit tests (`bun run test` = `vitest run`). There are 3 test files: `src/lib/policies/engine.test.ts`, `src/lib/cache-tags.test.ts`, and `src/lib/fs-atomic.test.ts`.

### Agent DevTools (next-browser)
The project includes `@vercel/next-browser` (dev dependency) so AI agents can inspect the running app from the terminal (component trees, PPR shells, errors, network, screenshots). Requires Chromium via `bunx playwright install chromium` on first use.

```bash
bunx next-browser open http://localhost:3000
bunx next-browser snapshot   # accessibility tree with interactive refs
bunx next-browser errors     # build/runtime errors for current page
bunx next-browser close
```

Browser console warnings/errors are also forwarded to the dev server terminal automatically (`logging.browserToTerminal: 'warn'` in `next.config.ts`).

## Environment Variables

### Core Variables
- `AUTH_HTPASSWD`: Optional htpasswd string for authentication (if not set, authentication is disabled)
- `AUTH_SESSION_PASSWORD`: Password for encrypting sessions (at least 32 characters). Required in production when `AUTH_HTPASSWD` is set; development falls back to `AUTH_HTPASSWD` with a warning
- `DOCKER_HOST`: Optional Docker daemon endpoint (uses local socket by default). Supports `tcp://host:2375` (plain), `tcp://host:2376`/`https://` (TLS), `ssh://user@host` (SSH), and `unix://`/`npipe://`
- `NODE_ENV`: Environment mode (development/production)
- `TZ`: Timezone for scheduler (e.g., America/Guayaquil)

### Remote Docker Connection Variables
Used together with a remote `DOCKER_HOST`:
- `DOCKER_TLS_VERIFY`: Set to `1` to enable TLS on TCP connections
- `DOCKER_CERT_PATH`: Directory containing `ca.pem`, `cert.pem`, `key.pem` (standard Docker convention, read natively by docker-modem)
- `DOCKER_TLS_CA` / `DOCKER_TLS_CERT` / `DOCKER_TLS_KEY`: Inline PEM content (alternative to `DOCKER_CERT_PATH`; takes precedence)
- `DOCKER_SSH_KEY_FILE`: Path to the SSH private key file (for `ssh://` connections)
- `DOCKER_SSH_KEY`: SSH private key content (alternative to `DOCKER_SSH_KEY_FILE`; supports `\n`-escaped newlines; takes precedence)
- `DOCKER_SSH_KEY_PASSPHRASE`: Passphrase for the SSH private key (if applicable)
- `SSH_AUTH_SOCK`: Optional SSH agent socket (handled natively by docker-modem as a fallback)

### Notification System Variables
- `NOTIFICATIONS_ENABLED`: Enable or disable the entire notification system (default: false)
- `NOTIFICATIONS_LANGUAGE`: Default language for notifications (en, es, pt) (default: en)
- `NOTIFICATIONS_CRON_SCHEDULE`: Cron expression for update checks (default: "0 */6 * * *")
- `TZ`: Timezone for the scheduler (e.g., America/Guayaquil)

### Notification Provider Variables
- `TELEGRAM_ENABLED`: Enable Telegram notifications
- `TELEGRAM_BOT_TOKEN`: Telegram bot token from @BotFather
- `TELEGRAM_CHAT_ID`: Chat ID for notifications
- `NTFY_ENABLED`: Enable ntfy notifications
- `NTFY_TOPIC`: ntfy topic name
- `NTFY_SERVER`: Optional custom ntfy server (default: https://ntfy.sh)
- `NTFY_USERNAME` / `NTFY_PASSWORD`: Optional ntfy authentication (user/password; use either this or `NTFY_TOKEN`, not both)
- `NTFY_TOKEN`: Optional ntfy authentication token
- `DISCORD_ENABLED`: Enable Discord notifications
- `DISCORD_WEBHOOK_URL`: Discord webhook URL

### GitHub Container Registry Support
- `GITHUB_GHCR_TOKEN`: GitHub Personal Access Token with read:packages permission for better GHCR image information

## Authentication Setup

The application supports optional authentication using htpasswd format:

1. Generate htpasswd entry using the API (`/api/htpasswd-hash`) or external tools
2. Set the `AUTH_HTPASSWD` environment variable with the htpasswd entry
3. Set `AUTH_SESSION_PASSWORD` with a secure password of at least 32 characters (required in production when auth is enabled)
4. When enabled, users will be redirected to `/login` page for authentication

### Authentication API Usage
```bash
# Generate hash in format Bcrypt
curl -X POST http://localhost:3000/api/htpasswd-hash \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "mipassword", "format": "bcrypt"}'
```

## Notification System Configuration

The application includes a configurable notification system for Docker image updates:

### Providers Supported
- **Telegram**: Requires bot token and chat ID
- **ntfy**: Requires topic name, supports custom servers
- **Discord**: Requires webhook URL

### Persistent Storage
- Notification state is stored in `data/dashboard-state.json`
- When using Docker, mount this directory as a volume to persist state across restarts

### Health Check
- Check notification system status at `/api/notifications/health`
- Trigger manual check with POST to `/api/notifications/test`

## Docker Deployment

### Direct Connection (compose.prod.yaml)
- Mounts `/var/run/docker.sock` directly to container
- Requires proper user/group permissions (user: "1001:988" format)
- More direct but requires Docker socket access

### Proxy Connection (compose.proxy.yaml)
- Uses tecnativa/docker-socket-proxy for security
- Allows read operations and image pulls (CONTAINERS=1, IMAGES=1, POST=1)
- POST=1 is required because the dashboard can pull image updates
- Safer as it doesn't expose full Docker socket to application

### Multi-architecture Builds
- Supports amd64 and arm64 platforms
- Use `docker buildx` for building and pushing to Docker Hub

## Key Implementation Details

1. **Docker Connection Handling**:
   - Uses singleton pattern to prevent multiple connections in development mode
   - Platform-specific Docker socket configuration (Windows named pipe vs Unix socket)
   - Supports remote Docker daemons over TCP (plain), TCP+TLS, and SSH via `DOCKER_HOST`
   - Host/port/protocol/user parsing is delegated to docker-modem; the app only injects the SSH private key/passphrase and inline TLS certificate content that docker-modem cannot resolve on its own
   - Key/certificate material can be supplied as a file path or as inline environment content (with `\n`-escaped newlines)
   - SSH uses `ssh2` and `docker system dial-stdio`; limited to the standard port 22

2. **Image Update Checking**:
   - Queries Docker Hub API to compare local image digests with remote versions
   - Parses semantic versioning information from Docker tags
   - Prioritizes stable versions over release candidates or beta versions
   - Handles local/private images that don't exist on Docker Hub
   - Supports GitHub Container Registry with optional PAT for better information
   - Handles special registries like lscr.io and docker.hyperdx.io that proxy Docker Hub

3. **Server-Side Data Fetching**:
   - Uses React Server Components for data fetching
   - `cacheComponents: true` in `next.config.ts`; cached readers use `'use cache'` scopes with explicit `cacheLife`/`cacheTag` in `src/lib/docker-inventory.ts` (containers, images, connection) and `src/lib/registry-updates.ts` (registry checks)
   - Cache tags and profiles are centralized in `src/lib/cache-tags.ts` (`CACHE_TAGS`, `REFRESH_TAGS`); the dashboard refresh button revalidates them via `updateTag` in `src/components/dashboard-gate.tsx`
   - A single `instant = false` opt-out in `src/app/layout.tsx` covers the root layout (CSP nonce header + `<html lang>`); everything else is a static shell that streams data via Suspense

4. **UI Features**:
   - Responsive card-based layout for container information
   - Status badges for container states (running, stopped, etc.)
   - Direct links to Docker Hub for images with available updates
   - Debug information via collapsible JSON views
   - Statistics summary showing update status counts
   - Internationalization support with language detection

5. **Security Features**:
   - HTTP-only cookies for session management via iron-session
   - Proxy-based authentication guard (`src/proxy.ts`, named `proxy` export with a `matcher`) redirecting unauthenticated users to `/login`
   - Secure cookie settings (secure flag in production)
   - Support for Docker socket proxy for enhanced security
   - Salted password hashes with multiple supported formats

6. **Notification Scheduler**:
   - Initialized via Next.js instrumentation API (`src/instrumentation.ts`)
   - Runs background checks based on cron schedule
   - Includes initial check after startup (30 seconds delay)
   - Validates provider configurations before starting

## Additional Notes

- The application uses Dockerode for Docker daemon communication with platform-specific socket handling
- It supports multiple registry types including Docker Hub, GitHub Container Registry (GHCR), and special proxy registries
- The policy engine handles semantic versioning logic to determine appropriate update recommendations
- Notification deduplication prevents repeated alerts for the same updates
- The application is designed to work with monitoring tools like Uptime Kuma via the health endpoint

<!-- CODEGRAPH_START -->
## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo root), reach for it BEFORE grep/find or reading files when you need to understand or locate code:

- **MCP tool** (when available): `codegraph_explore` answers most code questions in one call — the relevant symbols' verbatim source plus the call paths between them, including dynamic-dispatch hops grep can't follow. Name a file or symbol in the query to read its current line-numbered source. If it's listed but deferred, load it by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` prints the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the user's decision.
<!-- CODEGRAPH_END -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
