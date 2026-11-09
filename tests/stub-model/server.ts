import { createServer } from "node:http";

export type Recorded = { url: string; model: string; stream: boolean; tools: string[]; found: string[] };

const REPLY = "ok";

export function startStub(port: number, markers: string[] = [], override?: (url: string) => { status: number; body: object } | undefined) {
  const requests: Recorded[] = [];

  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : {};
    const url = req.url ?? "";

    const forced = override?.(url);
    if (forced) {
      res.statusCode = forced.status;
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(forced.body));
      return;
    }

    if (req.method === "GET" && url.endsWith("/models")) {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ object: "list", data: [{ id: "stub-1", object: "model" }] }));
      return;
    }
    if (req.method !== "POST" || !url.endsWith("/chat/completions")) {
      res.statusCode = 404;
      res.end();
      return;
    }

    const tools: string[] = (body.tools ?? []).map((tool: { function?: { name: string }; name?: string }) => tool.function?.name ?? tool.name);
    const stream = body.stream === true;
    const text = JSON.stringify(body);
    requests.push({ url, model: body.model, stream, tools, found: markers.filter((marker) => text.includes(marker)) });

    const base = { id: "chatcmpl-stub", created: 0, model: body.model ?? "stub-1" };
    const usage = { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 };
    if (!stream) {
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          ...base,
          object: "chat.completion",
          choices: [{ index: 0, message: { role: "assistant", content: REPLY }, finish_reason: "stop" }],
          usage,
        }),
      );
      return;
    }
    res.setHeader("content-type", "text/event-stream");
    const chunk = (delta: object, finish: string | null) => ({
      ...base,
      object: "chat.completion.chunk",
      choices: [{ index: 0, delta, finish_reason: finish }],
    });
    res.write(`data: ${JSON.stringify(chunk({ role: "assistant", content: REPLY }, null))}\n\n`);
    res.write(`data: ${JSON.stringify({ ...chunk({}, "stop"), usage })}\n\n`);
    res.end("data: [DONE]\n\n");
  });

  return new Promise<{ requests: Recorded[]; close: () => Promise<void> }>((resolve) => {
    server.listen(port, "0.0.0.0", () =>
      resolve({ requests, close: () => new Promise((done) => server.close(() => done())) }),
    );
  });
}
