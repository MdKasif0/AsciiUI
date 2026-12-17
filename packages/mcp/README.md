# asciiui-mcp

An MCP server for [AsciiUI](https://asciiui.site), the free library of original ASCII art components and animations.
It lets your AI coding tool find a piece, read its props and install it in your project.

```bash
claude mcp add asciiui -- npx -y asciiui-mcp
```

Cursor (`.cursor/mcp.json`) and VS Code (`.vscode/mcp.json`): see [asciiui.site/mcp](https://asciiui.site/mcp/).

Then ask: "add an ASCII loader to my hero".

## Tools

- `search_pieces(query, kind?, job?)`: up to 8 matches, each with name, job, aspect and a preview image URL.
- `get_piece(name)`: props, usage, and the install command for this project's package manager.
- `install_piece(name, props?)`: writes the piece and the runtime it needs into your components folder (read from
  `components.json`, or ask), the same files `npx shadcn add https://asciiui.site/r/<name>.json` writes, and returns
  the line to place. A file you changed is left alone unless you say to overwrite it. With no React in the project it
  returns the `<ascii-piece>` script tag instead.

It reads `https://asciiui.site/llms-full.txt` and the registry items at `/r/*.json` as it runs, so new pieces appear
without a new version of this package. Set `ASCIIUI_SITE` to read another copy of the site (a local preview).
Logs go to stderr.

## Develop

```bash
pnpm --filter asciiui-mcp build
ASCIIUI_SITE=http://localhost:3000 node packages/mcp/dist/index.js
```

MIT licence.
