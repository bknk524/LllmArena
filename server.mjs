import { createReadStream } from "node:fs";
import { access, readFile, readdir, stat, unlink } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, isAbsolute, join, relative, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const rootDir = dirname(fileURLToPath(import.meta.url));
const publicDir = join(rootDir, "public");
const port = Number.parseInt(process.env.PORT || "4173", 10);
const host = process.env.HOST || "127.0.0.1";

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const providerDefaults = {
  ollama: "http://localhost:11434",
  openai: "http://localhost:1234/v1"
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    if (req.method === "POST" && url.pathname === "/api/models") {
      const body = await readJson(req);
      const models = await listModels(body);
      return sendJson(res, 200, { models });
    }

    if (req.method === "POST" && url.pathname === "/api/chat") {
      const body = await readJson(req);
      const result = await runChat(body);
      return sendJson(res, 200, result);
    }

    if (req.method === "POST" && url.pathname === "/api/codex-evaluate") {
      const body = await readJson(req);
      const result = await runCodexEvaluation(body);
      return sendJson(res, 200, result);
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      return sendJson(res, 405, { error: "許可されていないメソッドです" });
    }

    return await serveStatic(url.pathname, req, res);
  } catch (error) {
    const status = error.statusCode || 500;
    return sendJson(res, status, { error: error.message || "予期しないサーバーエラーが発生しました" });
  }
}).listen(port, host, () => {
  console.log(`ローカルLLMアリーナを起動しました: http://${host}:${port}`);
});

async function readJson(req) {
  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2_000_000) {
      throw httpError(413, "リクエスト本文が大きすぎます");
    }
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw httpError(400, "リクエスト本文は有効なJSONである必要があります");
  }
}

async function serveStatic(pathname, req, res) {
  const requestedPath = decodeStaticPathname(pathname);
  const filePath = resolve(publicDir, `.${requestedPath}`);
  const relPath = relative(publicDir, filePath);

  if (relPath.startsWith("..") || isAbsolute(relPath)) {
    return sendJson(res, 403, { error: "アクセスできません" });
  }

  try {
    await readFile(filePath);
  } catch {
    return sendJson(res, 404, { error: "見つかりません" });
  }

  res.writeHead(200, {
    "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream",
    "Cache-Control": "no-store"
  });

  if (req.method === "HEAD") {
    return res.end();
  }

  createReadStream(filePath).pipe(res);
}

function decodeStaticPathname(pathname) {
  if (pathname === "/") {
    return "/index.html";
  }

  // URLの壊れたパーセントエンコードでプロセスを落とさず、HTTPエラーとして扱う。
  try {
    return decodeURIComponent(pathname);
  } catch {
    throw httpError(400, "URLのエンコードが不正です");
  }
}

async function listModels(config = {}) {
  const provider = normalizeProvider(config.provider);
  const baseUrl = cleanBaseUrl(config.baseUrl || providerDefaults[provider]);

  if (provider === "ollama") {
    const data = await fetchJson(`${baseUrl}/api/tags`, {
      method: "GET",
      timeoutMs: 15_000
    });
    return (data.models || []).map((model) => model.name).filter(Boolean).sort();
  }

  const headers = {};
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  const data = await fetchJson(`${baseUrl}/models`, {
    method: "GET",
    headers,
    timeoutMs: 15_000
  });

  return (data.data || []).map((model) => model.id).filter(Boolean).sort();
}

async function runChat(body = {}) {
  const provider = normalizeProvider(body.provider);
  const model = String(body.model || "").trim();

  if (!model) {
    throw httpError(400, "モデルを指定してください");
  }

  const messages = normalizeMessages(body.messages);
  const baseUrl = cleanBaseUrl(body.baseUrl || providerDefaults[provider]);
  const temperature = clampNumber(body.temperature, 0, 2, 0.7);
  const maxTokens = clampNumber(body.maxTokens, 1, 32768, 1024);
  const timeoutMs = clampNumber(body.timeoutMs, 1_000, 600_000, 120_000);
  const startedAt = performance.now();

  if (provider === "ollama") {
    const data = await fetchJson(`${baseUrl}/api/chat`, {
      method: "POST",
      timeoutMs,
      body: {
        model,
        messages,
        stream: false,
        options: {
          temperature,
          num_predict: maxTokens
        }
      }
    });

    const content = data.message?.content || data.response || "";
    const durationMs = Math.round(performance.now() - startedAt);
    return {
      provider,
      model,
      content,
      durationMs,
      promptTokens: data.prompt_eval_count || null,
      completionTokens: data.eval_count || estimateTokens(content),
      totalTokens: (data.prompt_eval_count || 0) + (data.eval_count || 0) || null,
      rawMetrics: pickMetrics(data, [
        "total_duration",
        "load_duration",
        "prompt_eval_count",
        "prompt_eval_duration",
        "eval_count",
        "eval_duration"
      ])
    };
  }

  const headers = {};
  if (body.apiKey) {
    headers.Authorization = `Bearer ${body.apiKey}`;
  }

  const data = await fetchJson(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    timeoutMs,
    body: {
      model,
      messages,
      temperature,
      max_tokens: maxTokens
    }
  });

  const content = data.choices?.[0]?.message?.content || data.choices?.[0]?.text || "";
  const usage = data.usage || {};
  const durationMs = Math.round(performance.now() - startedAt);

  return {
    provider,
    model,
    content,
    durationMs,
    promptTokens: usage.prompt_tokens || null,
    completionTokens: usage.completion_tokens || estimateTokens(content),
    totalTokens: usage.total_tokens || null,
    rawMetrics: usage
  };
}

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 120_000);

  try {
    const response = await fetch(url, {
      method: options.method || "GET",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal
    });

    const text = await response.text();
    const data = parseJsonText(text);

    if (!response.ok) {
      const message = data?.error?.message || data?.error || text || response.statusText;
      throw httpError(response.status, `${response.status} ${response.statusText}: ${shorten(message)}`);
    }

    return data || {};
  } catch (error) {
    if (error.name === "AbortError") {
      throw httpError(504, `リクエストが${options.timeoutMs || 120_000}msでタイムアウトしました`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeProvider(provider) {
  if (provider === "ollama" || provider === "openai") {
    return provider;
  }
  throw httpError(400, "プロバイダーは ollama または openai を指定してください");
}

function normalizeMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw httpError(400, "メッセージを指定してください");
  }

  const normalized = messages
    .map((message) => ({
      role: ["system", "user", "assistant"].includes(message.role) ? message.role : "user",
      content: String(message.content || "").trim()
    }))
    .filter((message) => message.content);

  if (!normalized.length) {
    throw httpError(400, "メッセージ本文を入力してください");
  }

  return normalized;
}

function cleanBaseUrl(value) {
  const baseUrl = String(value || "").trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw httpError(400, "ベースURLを指定してください");
  }
  return baseUrl;
}

function parseJsonText(text) {
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function pickMetrics(source, keys) {
  return Object.fromEntries(keys.filter((key) => source[key] != null).map((key) => [key, source[key]]));
}

function estimateTokens(text) {
  return Math.max(1, Math.ceil(String(text || "").length / 4));
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, number));
}

function shorten(value) {
  const text = String(value || "");
  return text.length > 500 ? `${text.slice(0, 500)}...` : text;
}

function sendJson(res, statusCode, value) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(value));
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function runCodexEvaluation(body = {}) {
  const prompt = String(body.prompt || "").trim();
  if (!prompt) {
    throw httpError(400, "評価依頼プロンプトを指定してください");
  }

  const codexPath = await findCodexExecutable();
  const timeoutMs = clampNumber(body.timeoutMs, 30_000, 1_800_000, 900_000);
  const outputPath = join(tmpdir(), `local-llm-arena-codex-${randomUUID()}.json`);
  const schemaPath = join(rootDir, "codex-eval-output.schema.json");
  const startedAt = performance.now();

  try {
    await access(schemaPath);
    const run = await runProcess(codexPath, [
      "exec",
      "--ephemeral",
      "--sandbox",
      "read-only",
      "--cd",
      rootDir,
      "--output-schema",
      schemaPath,
      "--output-last-message",
      outputPath,
      prompt
    ], { timeoutMs });

    const output = await readFile(outputPath, "utf8").catch(() => "");
    const parsed = parseJsonText(output);

    if (!parsed) {
      throw httpError(502, `Codexの評価結果をJSONとして読めませんでした: ${shorten(output || run.stdout || run.stderr)}`);
    }

    return {
      durationMs: Math.round(performance.now() - startedAt),
      result: parsed,
      stdout: shorten(run.stdout),
      stderr: shorten(run.stderr)
    };
  } finally {
    await unlink(outputPath).catch(() => {});
  }
}

async function findCodexExecutable() {
  if (process.env.CODEX_EXEC_PATH) {
    await access(process.env.CODEX_EXEC_PATH);
    return process.env.CODEX_EXEC_PATH;
  }

  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) {
    throw httpError(500, "LOCALAPPDATAが見つからないためCodex CLIを探せません");
  }

  const binDir = join(localAppData, "OpenAI", "Codex", "bin");
  const entries = await readdir(binDir, { withFileTypes: true }).catch(() => []);
  const candidates = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const exePath = join(binDir, entry.name, "codex.exe");
    try {
      const info = await stat(exePath);
      candidates.push({ exePath, mtimeMs: info.mtimeMs });
    } catch {
      // Ignore non-Codex runtime directories.
    }
  }

  candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);

  if (!candidates.length) {
    throw httpError(500, "Codex CLIが見つかりませんでした");
  }

  return candidates[0].exePath;
}

function runProcess(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: rootDir,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const stdout = [];
    const stderr = [];
    const timeout = setTimeout(() => {
      child.kill();
      reject(httpError(504, `Codex評価が${options.timeoutMs}msでタイムアウトしました`));
    }, options.timeoutMs || 900_000);

    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.on("error", (error) => {
      clearTimeout(timeout);
      reject(httpError(500, `Codex CLIの起動に失敗しました: ${error.message}`));
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      const out = Buffer.concat(stdout).toString("utf8");
      const err = Buffer.concat(stderr).toString("utf8");
      if (code !== 0) {
        reject(httpError(502, `Codex CLIが失敗しました (${code}): ${shorten(err || out)}`));
        return;
      }
      resolve({ stdout: out, stderr: err });
    });
  });
}
