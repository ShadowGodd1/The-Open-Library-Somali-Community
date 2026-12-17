#!/usr/bin/env node
/**
 * Capture marketing/documentation screenshots of the running OLSC web app
 * using a locally installed Chrome/Chromium/Edge via the DevTools protocol.
 *
 * Usage:
 *   1. Start the app (e.g. `pnpm build && pnpm start`, or `pnpm dev` and set OLSC_URL)
 *   2. node scripts/capture_screenshots.mjs
 *
 * Environment:
 *   OLSC_URL     Base URL of the running site (default http://127.0.0.1:8787)
 *   CHROME_PATH  Path to a Chrome/Chromium/Edge binary (auto-detected when omitted)
 *   OLSC_SHOT_DIR Output directory (default docs/screenshots)
 *
 * Outputs 2x-scaled PNGs to docs/screenshots/ (gitignored) unless OLSC_SHOT_DIR is set.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = (process.env.OLSC_URL || "http://127.0.0.1:8787").replace(/\/$/, "");
const OUT_DIR = path.resolve(process.env.OLSC_SHOT_DIR || path.join(process.cwd(), "docs", "screenshots"));
const PORT = Number(process.env.OLSC_SHOT_PORT || 9337);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    path.join(process.env.LOCALAPPDATA || "", "Google", "Chrome", "Application", "chrome.exe"),
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ].filter(Boolean);
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error("No Chrome/Chromium/Edge binary found. Set CHROME_PATH to your browser executable.");
  }
  return found;
}

async function main() {
  const chromePath = findChrome();
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const profile = path.join(os.tmpdir(), "opencode", `olsc-screenshots-${Date.now()}`);
  fs.mkdirSync(profile, { recursive: true });
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--disable-background-networking",
      "--disable-component-update",
      "--disable-sync",
      "--hide-scrollbars",
      "--force-color-profile=srgb",
      "--disable-features=Translate,MediaRouter,OptimizationHints",
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      try {
        const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
        if (res.ok) break;
      } catch {
        // keep waiting for Chrome to start
      }
      if (attempt === 79) throw new Error("Timed out waiting for headless Chrome");
      await sleep(250);
    }

    const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let seq = 0;
    const pending = new Map();
    const listeners = new Map();
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const entry = pending.get(msg.id);
        if (entry) {
          pending.delete(msg.id);
          if (msg.error) entry.reject(new Error(msg.error.message));
          else entry.resolve(msg.result);
        }
      } else {
        for (const fn of listeners.get(msg.method) ?? []) fn(msg.params);
      }
    };
    const send = (method, params = {}) => {
      const id = ++seq;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    };
    const once = (method) =>
      new Promise((resolve) => {
        const fn = (params) => {
          listeners.set(
            method,
            (listeners.get(method) ?? []).filter((entry) => entry !== fn),
          );
          resolve(params);
        };
        listeners.set(method, [...(listeners.get(method) ?? []), fn]);
      });

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Network.enable");

    const evaluate = async (expression) => {
      const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || "evaluate failed");
      return result.result?.value;
    };

    const waitReady = async () => {
      await evaluate(`(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const imgs = [...document.images];
        await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
          setTimeout(resolve, 5000);
        })));
        await new Promise((resolve) => setTimeout(resolve, 700));
        return true;
      })()`);
    };

    const goto = async (url) => {
      const loaded = once("Page.loadEventFired");
      await send("Page.navigate", { url });
      await Promise.race([loaded, sleep(20000)]);
      for (let i = 0; i < 40; i += 1) {
        const ready = await evaluate(`Boolean(document.querySelector("#root")?.children.length)`);
        if (ready) break;
        await sleep(200);
      }
      await waitReady();
    };

    const setStorage = async (keys) => {
      await goto(`${BASE}/?prep=${Date.now()}#/`);
      const script = [
        "localStorage.clear();",
        ...Object.entries(keys).map(
          ([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(String(value))});`,
        ),
      ].join(" ");
      await evaluate(script);
    };

    const capture = async ({ file, route, keys = {}, width = 1440, height = 1000, fullPage = false }) => {
      await send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 2,
        mobile: width < 600,
      });
      await setStorage(keys);
      await goto(`${BASE}/#${route}`);
      const params = { format: "png", fromSurface: true };
      if (fullPage) {
        const metrics = await send("Page.getLayoutMetrics");
        const size = metrics.cssContentSize;
        Object.assign(params, {
          captureBeyondViewport: true,
          clip: { x: 0, y: 0, width: size.width, height: size.height, scale: 1 },
        });
      }
      const shot = await send("Page.captureScreenshot", params);
      const dest = path.join(OUT_DIR, file);
      fs.writeFileSync(dest, Buffer.from(shot.data, "base64"));
      const overflow = await evaluate(`document.documentElement.scrollWidth > innerWidth`);
      console.log(`saved ${path.relative(process.cwd(), dest)} (${fs.statSync(dest).size} bytes${overflow ? ", HORIZONTAL OVERFLOW" : ""})`);
    };

    const enc = (code) => encodeURIComponent(code);

    await capture({ file: "home-desktop-so.png", route: "/" });
    await capture({ file: "home-full-so.png", route: "/", fullPage: true });
    await capture({ file: "collections-desktop-so.png", route: "/collections" });
    await capture({
      file: "search-fulltext-en.png",
      route: "/search?q=Hadraawi",
      keys: { "olsc:locale": "en" },
      height: 1120,
    });
    await capture({
      file: "reader-pdf-desktop-so.png",
      route: `/read/${enc("IA·TXT·E95D26")}`,
      height: 1100,
    });
    await capture({
      file: "reader-text-arabic-dark.png",
      route: `/read/${enc("IA·TXT·7BB805")}?page=1`,
      keys: { "olsc:locale": "ar", "olsc:readerDark": "1", "olsc:readerFont": "serif" },
    });
    await capture({
      file: "reader-text-en.png",
      route: `/read/${enc("IA·TXT·7BB805")}?page=1`,
      keys: { "olsc:locale": "en", "olsc:readerFont": "serif" },
    });
    await capture({
      file: "mobile-home-so.png",
      route: "/",
      width: 390,
      height: 844,
    });
    await capture({
      file: "mobile-reader-pdf-so.png",
      route: `/read/${enc("IA·TXT·E95D26")}`,
      width: 390,
      height: 844,
    });

    ws.close();
  } finally {
    chrome.kill();
    await sleep(500);
    try {
      fs.rmSync(profile, { recursive: true, force: true });
    } catch {
      // Ignore temporary profile cleanup errors.
    }
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
