import { existsSync, type FSWatcher, watch } from "node:fs";
import type { ServerResponse } from "node:http";
import { join } from "node:path";
import { exec } from "../exec.ts";
import type { Handler, StudioApi } from "./types.ts";
import { getSessionIdFromRequest, resolveWorkspacePaths } from "./workspace.ts";

export type WatchRefreshReason = "config" | "design" | "manifest" | "captures";

interface ClientConnection {
  res: ServerResponse;
  sessionId: string;
}

interface SessionWatchChannel {
  clients: Set<ClientConnection>;
  watchers: FSWatcher[];
  debounceTimer: ReturnType<typeof setTimeout> | null;
  pendingReason: WatchRefreshReason | null;
  manifestBusy: boolean;
  manifestQueued: boolean;
  lastInternalWriteAt: number;
}

const channels = new Map<string, SessionWatchChannel>();

/**
 * Records an internal Studio API mutation so the watcher can suppress
 * redundant echo refreshes when Studio itself writes design/capture files.
 */
export function markInternalWrite(sessionId: string): void {
  const suffix = `::${sessionId}`;
  const now = Date.now();
  for (const [key, ch] of channels.entries()) {
    if (key.endsWith(suffix)) {
      ch.lastInternalWriteAt = now;
    }
  }
}

function sendSse(res: ServerResponse, event: string, payload: Record<string, unknown>): void {
  if (res.writableEnded || res.destroyed) return;
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    // Ignore closed socket writes; close listener cleans up client
  }
}

function broadcast(channel: SessionWatchChannel, reason: WatchRefreshReason): void {
  const payload = { reason, ts: Date.now() };
  for (const client of channel.clients) {
    sendSse(client.res, "refresh", payload);
  }
}

function attachSafeWatch(
  targetPath: string,
  opts: { recursive?: boolean },
  onChange: (filename: string) => void,
): FSWatcher | null {
  if (!existsSync(targetPath)) return null;
  try {
    const watcher = watch(targetPath, opts, (_eventType, filename) => {
      onChange(filename ? String(filename) : "");
    });
    watcher.on("error", () => {
      // Ignore transient unlink/permission watch errors on ephemeral directories
    });
    return watcher;
  } catch {
    if (opts.recursive) {
      // Fallback for Linux kernels/platforms where recursive fs.watch is unsupported
      return attachSafeWatch(targetPath, { recursive: false }, onChange);
    }
    return null;
  }
}

function startWatchersForSession(
  api: StudioApi,
  sessionId: string,
  channel: SessionWatchChannel,
): void {
  const paths = resolveWorkspacePaths(api, sessionId);
  const rawDir = join(paths.outDir, "raw");
  const isMockCli = api.cli[0] === "echo";

  const triggerManifestAndBroadcast = async () => {
    if (isMockCli) {
      broadcast(channel, "config");
      return;
    }
    if (channel.manifestBusy) {
      channel.manifestQueued = true;
      return;
    }
    channel.manifestBusy = true;
    try {
      const [bin, ...prefix] = api.cli;
      await exec(bin!, [...prefix, "manifest", "--config", paths.configPath], { quiet: true });
      broadcast(channel, "config");
    } catch {
      // Still notify studio so user sees latest state/error if config had syntax issues
      broadcast(channel, "config");
    } finally {
      channel.manifestBusy = false;
      if (channel.manifestQueued) {
        channel.manifestQueued = false;
        void triggerManifestAndBroadcast();
      }
    }
  };

  const scheduleRefresh = (reason: WatchRefreshReason) => {
    // Coalesce burst file writes (e.g., frame / capture batches) into a single smooth refresh
    if (channel.pendingReason !== "config") {
      channel.pendingReason = reason;
    }
    if (channel.debounceTimer) clearTimeout(channel.debounceTimer);
    channel.debounceTimer = setTimeout(() => {
      channel.debounceTimer = null;
      const finalReason = channel.pendingReason ?? "manifest";
      channel.pendingReason = null;

      if (finalReason === "config") {
        void triggerManifestAndBroadcast();
      } else {
        broadcast(channel, finalReason);
      }
    }, 250);
  };

  // 1. Watch config directory for external config / design edits
  const cfgWatcher = attachSafeWatch(paths.configDir, { recursive: false }, (filename) => {
    if (!filename) return;
    if (filename === "appassets.config.ts") {
      if (Date.now() - channel.lastInternalWriteAt < 1200) return;
      scheduleRefresh("config");
    } else if (filename === "appassets.design.json") {
      if (Date.now() - channel.lastInternalWriteAt < 1200) return;
      scheduleRefresh("design");
    } else if (filename === "out" && channel.watchers.length === 1) {
      // out/ created after studio booted — attach output watchers lazily
      const webW = attachSafeWatch(paths.webDir, { recursive: false }, (f) => {
        if (f === "store.json" || f === "icon.png") scheduleRefresh("manifest");
      });
      if (webW) channel.watchers.push(webW);
    }
  });
  if (cfgWatcher) channel.watchers.push(cfgWatcher);

  // 2. Watch out/web/ for CLI `manifest` or `frame` updates
  const webWatcher = attachSafeWatch(paths.webDir, { recursive: false }, (filename) => {
    if (!filename || filename === "store.json" || filename.startsWith("icon")) {
      if (Date.now() - channel.lastInternalWriteAt < 1200) return;
      scheduleRefresh("manifest");
    }
  });
  if (webWatcher) channel.watchers.push(webWatcher);

  // 3. Watch out/raw/ for external CLI `capture` image changes
  const rawWatcher = attachSafeWatch(rawDir, { recursive: true }, (filename) => {
    if (Date.now() - channel.lastInternalWriteAt < 1200) return;
    if (!filename || /\.(png|jpe?g|webp|json)$/i.test(filename)) {
      scheduleRefresh("captures");
    }
  });
  if (rawWatcher) channel.watchers.push(rawWatcher);
}

function cleanupChannelIfIdle(channelKey: string, channel: SessionWatchChannel): void {
  if (channel.clients.size > 0) return;
  if (channel.debounceTimer) {
    clearTimeout(channel.debounceTimer);
    channel.debounceTimer = null;
  }
  for (const w of channel.watchers) {
    try {
      w.close();
    } catch {
      // Ignore close errors
    }
  }
  channel.watchers.length = 0;
  channels.delete(channelKey);
}

/**
 * Serves GET /api/events as an SSE stream pushing `refresh` events when
 * local config, design sidecar, raw captures, or store manifest change on disk.
 */
export function eventsHandler(api: StudioApi): Handler {
  return (req, res) => {
    if (req.method !== "GET") {
      res.statusCode = 405;
      res.end("GET only");
      return;
    }

    const sessionId = getSessionIdFromRequest(req);
    const channelKey = `${api.paths.configDir}::${sessionId}`;

    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });

    let channel = channels.get(channelKey);
    if (!channel) {
      channel = {
        clients: new Set(),
        watchers: [],
        debounceTimer: null,
        pendingReason: null,
        manifestBusy: false,
        manifestQueued: false,
        lastInternalWriteAt: 0,
      };
      channels.set(channelKey, channel);
      startWatchersForSession(api, sessionId, channel);
    }

    const client: ClientConnection = { res, sessionId };
    channel.clients.add(client);

    // Send initial connection acknowledgement
    sendSse(res, "connected", { sessionId, ts: Date.now() });

    const keepalive = setInterval(() => {
      if (res.writableEnded || res.destroyed) return;
      try {
        res.write(": keepalive\n\n");
      } catch {
        // Closed connection handled below
      }
    }, 25000);
    if (typeof keepalive.unref === "function") keepalive.unref();

    const close = () => {
      clearInterval(keepalive);
      channel?.clients.delete(client);
      cleanupChannelIfIdle(channelKey, channel!);
    };

    req.on("close", close);
    res.on("close", close);
  };
}
