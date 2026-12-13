"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { CodePane } from "./process-steps";

export interface ApiRequestProps {
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  url: string;
  headers?: Record<string, string>;
  body?: string;
  response: {
    status: number;
    body: string | Record<string, unknown>;
  };
  description?: string;
}

type Phase = "idle" | "sending" | "done";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const REASONS: Record<number, string> = {
  200: "OK",
  201: "Created",
  202: "Accepted",
  204: "No Content",
  301: "Moved Permanently",
  302: "Found",
  304: "Not Modified",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  409: "Conflict",
  422: "Unprocessable Content",
  429: "Too Many Requests",
  500: "Internal Server Error",
  502: "Bad Gateway",
  503: "Service Unavailable",
};

/* A status is colored by what it means, and only the status. */
function statusTone(status: number) {
  if (status >= 400) return "text-negative";
  if (status >= 300) return "text-info";
  if (status >= 200) return "text-positive";
  return "text-ink-2";
}

function parse(data: string | Record<string, unknown>): unknown {
  return typeof data === "string" ? JSON.parse(data) : data;
}

const formatJson = (data: string | Record<string, unknown>) => {
  try {
    return JSON.stringify(parse(data), null, 2);
  } catch {
    return String(data);
  }
};

const compactJson = (data: string) => {
  try {
    return JSON.stringify(parse(data));
  } catch {
    return data;
  }
};

/* "POST /v1/kv/settings" up top; the host travels as the Host header, as it does on the wire. */
function splitUrl(url: string): { host: string | null; path: string } {
  try {
    const parsed = new URL(url);
    return { host: parsed.host, path: `${parsed.pathname}${parsed.search}` };
  } catch {
    return { host: null, path: url };
  }
}

/* Long hosts and paths wrap after a dot or slash, not mid-word. */
function breakable(value: string): ReactNode[] {
  return value
    .split(/(?<=[./])/)
    .flatMap((part, index) =>
      index === 0 ? [part] : [<wbr key={index} />, part]
    );
}

const buildCurlCommand = (
  method: string,
  url: string,
  headers: Record<string, string>,
  body?: string
) => {
  const lines = [
    method === "GET" ? `curl "${url}"` : `curl -X ${method} "${url}"`,
  ];

  for (const [key, value] of Object.entries(headers)) {
    lines.push(`  -H "${key}: ${value}"`);
  }

  if (body) {
    const hasContentType = Object.keys(headers).some(
      (key) => key.toLowerCase() === "content-type"
    );
    if (!hasContentType) lines.push(`  -H "Content-Type: application/json"`);
    lines.push(`  -d '${compactJson(body).replace(/'/g, "'\\''")}'`);
  }

  return lines.join(" \\\n");
};

export function ApiRequest({
  method,
  url,
  headers = {},
  body,
  response,
  description,
}: ApiRequestProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [view, setView] = useState<"http" | "curl">("http");
  const timer = useRef<number | undefined>(undefined);
  const reduceMotion = useReducedMotion();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const send = () => {
    if (phase === "sending") return;
    setPhase("sending");
    const start = performance.now();
    // Simulated: about one round trip to an edge worker, long enough to see.
    timer.current = window.setTimeout(
      () => {
        setElapsed(Math.round(performance.now() - start));
        setPhase("done");
      },
      180 + Math.random() * 220
    );
  };

  const { host, path } = splitUrl(url);
  const hasHost = Object.keys(headers).some(
    (key) => key.toLowerCase() === "host"
  );
  const headerRows: Array<[string, string]> = [
    ...(host && !hasHost ? [["Host", host] as [string, string]] : []),
    ...Object.entries(headers),
  ];
  const received = elapsed !== null;
  const reason = REASONS[response.status];

  return (
    <div className="figure">
      <div className="figure-head">
        <span className="figure-title flex min-w-0 items-baseline gap-2 font-mono text-caption">
          <span className="shrink-0">{method}</span>
          <span className="min-w-0 truncate font-normal" title={url}>
            {path}
          </span>
        </span>
        <button
          type="button"
          className="figure-button shrink-0 aria-disabled:cursor-default"
          data-variant="primary"
          onClick={send}
          aria-disabled={phase === "sending" || undefined}
        >
          Send
        </button>
      </div>

      <div className="figure-body flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-caption text-ink-2">Request</span>
            <div
              className="figure-segment"
              role="group"
              aria-label="Show the request as"
            >
              <button
                type="button"
                aria-pressed={view === "http"}
                onClick={() => setView("http")}
              >
                HTTP
              </button>
              <button
                type="button"
                aria-pressed={view === "curl"}
                onClick={() => setView("curl")}
              >
                cURL
              </button>
            </div>
          </div>

          {view === "http" ? (
            <>
              {headerRows.length > 0 && (
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 font-mono text-caption">
                  {headerRows.map(([key, value]) => (
                    <div key={key} className="contents">
                      <dt className="whitespace-nowrap text-ink-2">{key}</dt>
                      <dd className="text-ink [overflow-wrap:anywhere]">
                        {breakable(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {body && <CodePane code={formatJson(body)} />}
            </>
          ) : (
            <CodePane code={buildCurlCommand(method, url, headers, body)} />
          )}
        </div>

        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-4">
            <span className="text-caption text-ink-2">Response</span>
            <span
              role="status"
              aria-live="polite"
              className="font-mono text-caption tabular-nums"
            >
              {phase === "sending" ? (
                <span className="text-ink-2">Sending…</span>
              ) : received ? (
                <>
                  <span
                    className={cn("font-medium", statusTone(response.status))}
                  >
                    {response.status}
                    {reason ? ` ${reason}` : ""}
                  </span>
                  <span className="text-ink-3"> · {elapsed} ms</span>
                </>
              ) : (
                <span className="text-ink-3">Not sent</span>
              )}
            </span>
          </div>

          {/* The first answer opens its space; later sends dim it until the new one lands. */}
          {received && (
            <motion.div
              className="overflow-hidden"
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }
              }
              animate={
                reduceMotion ? { opacity: 1 } : { opacity: 1, height: "auto" }
              }
              transition={{ duration: 0.24, ease: EASE_OUT }}
            >
              <motion.div
                className="pt-3"
                initial={false}
                animate={{ opacity: phase === "sending" ? 0.4 : 1 }}
                transition={{ duration: 0.15, ease: EASE_OUT }}
              >
                <CodePane code={formatJson(response.body)} />
              </motion.div>
            </motion.div>
          )}
        </div>
      </div>

      {description && <div className="figure-foot">{description}</div>}
    </div>
  );
}
