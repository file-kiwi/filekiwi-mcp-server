# filekiwi-mcp-server

Model Context Protocol (MCP) server for [file.kiwi](https://file.kiwi/) E2E encrypted file upload and sharing (**api.file.kiwi v3**).

## Tools

- **`upload_to_kiwi`**: Uploads local files directly to `file.kiwi` via **API v3** and returns a shareable encrypted URL immediately. Requires a one-time **OAuth 2.0 (PKCE)** login.
- **`create_empty_folder`**: Creates an empty WebFolder link for browser upload — **no authentication required**.

## Setup

### 1. Sign in once (required for `upload_to_kiwi`)

Run the one-time OAuth 2.0 (PKCE) browser login:

```bash
npx -y @file-kiwi/filekiwi-mcp-server login
# or
npx -y @file-kiwi/node login
```

Credentials are stored locally in `~/.config/filekiwi/auth.json` and refreshed automatically. You can revoke access anytime in **file.kiwi Dashboard → Settings**.

### 2. Test before connecting to an AI client

```bash
npx -y @file-kiwi/filekiwi-mcp-server "C:\Users\me\your_file.ext"
```

### 3. Add to Claude Code (CLI)

```bash
claude mcp add filekiwi -- npx -y @file-kiwi/filekiwi-mcp-server
```

### 4. Add to Claude Desktop / Other MCP Clients

```json
{
  "mcpServers": {
    "filekiwi": {
      "command": "npx",
      "args": ["-y", "@file-kiwi/filekiwi-mcp-server"]
    }
  }
}
```

## Limits

Standard email-verified `file.kiwi` member limits for API v3 direct uploads:

- **50 folders / day** (UTC)
- **100 files / day** (UTC, up to 10 files per folder)
- **No total size limit** (up to 999 GiB per file)
- Allowed file types match logged-in web uploads on `file.kiwi`.
- Need higher daily limits? Email **[api@file.kiwi](mailto:api@file.kiwi)** with your account email and intended use.

## FAQ

### Why is OAuth 2.0 login required for direct uploads?

To prevent automated abuse while keeping all file types available (matching web login), direct file uploads on `api.file.kiwi` v3 require signing in once with your `file.kiwi` account via OAuth 2.0 (PKCE). Creating an empty WebFolder for browser upload (`create_empty_folder`) does not require authentication.

### File deletion

Files are automatically deleted after 90 hours. See [API docs](https://file.kiwi/api) for full details.
