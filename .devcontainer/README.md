# VS Code/Cursor Dev Container

This directory contains configuration for VS Code and Cursor dev container support.

## Usage

### VS Code

1. Install the [Remote - Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) extension
2. Open the command palette (Cmd/Ctrl + Shift + P)
3. Select "Dev Containers: Reopen in Container"
4. VS Code will build and start the container

### Cursor

1. Install the [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) extension
2. Open the command palette (Cmd/Ctrl + Shift + P)
3. Select "Dev Containers: Reopen in Container"
4. Cursor will build and start the container

### Manual (Without VS Code/Cursor)

Use docker-compose directly:

```bash
docker-compose up -d
docker-compose exec kheavyhash sh
```

## Configuration

The `.devcontainer/devcontainer.json` file configures:

- Docker Compose integration
- VS Code/Cursor extensions (ESLint, Prettier, TypeScript, Vitest)
- Editor settings (format on save, etc.)
- Post-create commands (install dependencies, setup husky)
- Git config mounting

## Extensions Installed

- ESLint
- Prettier
- TypeScript (workspace version)
- Vitest Explorer
- EditorConfig

## Settings

- Format on save enabled
- ESLint auto-fix on save
- Uses workspace TypeScript version
- LF line endings
