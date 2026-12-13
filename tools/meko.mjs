// Minimal Meko MCP client over streamable HTTP. No dependencies.
// Needs MEKO_API_KEY in the environment.
const URL_ = process.env.MEKO_MCP_URL || "https://mcp.mekodata.ai/mcp";
let id = 0;

export async function call(name, args = {}) {
  const key = process.env.MEKO_API_KEY;
  if (!key) throw new Error("MEKO_API_KEY is not set");
  const res = await fetch(URL_, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "User-Agent": "meko-mcp-installer/1.0",
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method: "tools/call", params: { name, arguments: args } }),
  });
  const text = await res.text();
  const line = text.split("\n").find((l) => l.startsWith("data: ")) ?? text;
  const msg = JSON.parse(line.replace(/^data: /, ""));
  if (msg.error) throw new Error(`${name}: ${msg.error.message}`);
  const body = msg.result?.structuredContent ?? msg.result?.content?.map((c) => c.text).join("\n");
  if (msg.result?.isError) throw new Error(`${name}: ${typeof body === "string" ? body : JSON.stringify(body)}`);
  if (typeof body === "string") { try { return JSON.parse(body); } catch { return body; } }
  return body;
}
