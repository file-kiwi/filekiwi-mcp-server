#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  createEmptyFolder,
  createWebFolder,
  getAccessToken,
  login,
  startUpload,
} from "@file-kiwi/node";

const server = new McpServer({
  name: "filekiwi-mcp-server",
  version: "3.0.0",
});

server.tool(
  "upload_to_kiwi",
  "Upload local files to file.kiwi (API v3) and return the share URL. Requires a one-time OAuth 2.0 (PKCE) login (`npx @file-kiwi/node login` or FILEKIWI_ACCESS_TOKEN). IMPORTANT: Only real local file system paths work (e.g. C:\\Users\\username\\Desktop\\file.png). Virtual paths like /mnt/user-data/uploads/ will fail.",
  {
    filePaths: z
      .array(z.string())
      .describe(
        "Absolute local file system paths on the user's computer (e.g. C:\\Users\\username\\file.png). Do NOT use virtual paths like /mnt/user-data/uploads/."
      ),
    title: z.string().max(200).optional().describe("Optional WebFolder title."),
  },
  async ({ filePaths, title }) => {
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: [
                "OAuth 2.0 login is required before uploading files via api.file.kiwi v3.",
                "Run `npx @file-kiwi/node login` once in your terminal (or set FILEKIWI_ACCESS_TOKEN), then retry.",
                "If you prefer to upload in your browser without logging in via CLI, use the `create_empty_folder` tool instead.",
              ].join("\n"),
            },
          ],
        };
      }

      const webfolder = await createWebFolder({
        ...(title ? { title } : {}),
        accessToken,
        files: filePaths.map((fp) => ({ filepath: fp })),
      });

      // Start encrypted chunk upload in background
      startUpload(webfolder, { accessToken }).catch((err) => {
        console.error(`Upload error: ${err.message}`);
      });

      const url = webfolder.folderUrl || webfolder.webfolderUrl;
      return {
        content: [
          {
            type: "text",
            text: `Share link: ${url}\n\nUpload is in progress. The link works immediately — recipients can download files as chunks complete.`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

server.tool(
  "create_empty_folder",
  "Create an empty file.kiwi WebFolder link for browser upload (no authentication required). Return folderUrl to the user; the user uploads files in their browser within 24 hours.",
  {
    title: z.string().max(200).optional().describe("Optional WebFolder title."),
    mode: z
      .enum(["send", "share"])
      .optional()
      .describe("send for one-way sending; share for collaborator exchange."),
  },
  async ({ title, mode }) => {
    try {
      const folder = await createEmptyFolder({ title, mode });
      return {
        content: [
          {
            type: "text",
            text: `Empty WebFolder link: ${folder.folderUrl}\n\nOpen this link in your browser and upload at least one file within ${folder.uploadRequiredWithinHours} hours.`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// CLI mode: node index.js login | node index.js <file1> [file2] ...
const args = process.argv.slice(2);
if (args[0] === "login") {
  try {
    console.log("Opening file.kiwi OAuth 2.0 (PKCE) login in your browser...");
    await login({
      clientId: process.env.FILEKIWI_OAUTH_CLIENT_ID || "filekiwi-mcp",
      onAuthUrl: (url) => console.log(`\nIf your browser did not open, visit:\n  ${url}\n`),
    });
    console.log("Signed in successfully. You can now use upload_to_kiwi in your MCP client.");
    process.exit(0);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
} else if (args.length > 0) {
  try {
    const webfolder = await createWebFolder({
      files: args.map((fp) => ({ filepath: fp })),
    });

    const url = webfolder.folderUrl || webfolder.webfolderUrl;
    console.log(`Share link: ${url}`);
    console.log(`Uploading ${webfolder.files.length} file(s)...`);

    await startUpload(webfolder, {
      onFileComplete: (file) => {
        console.log(`  ✓ ${file.fileId || file.fid} complete`);
      },
    });

    console.log("Upload complete.");
    process.exit(0);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
} else {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
