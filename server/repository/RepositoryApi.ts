// HTTP request handling for the repository. Lives next to Repository so the
// persistence layer and its API stay together. Node-only (never import in browser).
import type { IncomingMessage, ServerResponse } from "node:http";
import { Card, type CardRecord } from "../../src/model/Card.ts";
import { Repository } from "./Repository.ts";

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<string> {
  let data = "";
  for await (const chunk of req) data += chunk;
  return data;
}

/**
 * Respond to any `/api/cards` request.
 * @returns true if the request matched and a response was sent.
 */
export async function handleRepositoryRequest(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<boolean> {
  const parts = (req.url ?? "").split("/").filter(Boolean);
  if (parts[0] !== "api" || parts[1] !== "cards") return false;

  // GET /api/cards
  if (req.method === "GET" && parts.length === 2) {
    const cards = await Repository.readCardsFromRepository();
    json(
      res,
      200,
      cards.map((card) => card.toRecord()),
    );
    return true;
  }

  // POST /api/cards  (body: CardRecord[])
  if (req.method === "POST" && parts.length === 2) {
    const records = JSON.parse(await readBody(req)) as CardRecord[];
    await Repository.addCardsToRepository(records.map((r) => Card.fromRecord(r)));
    json(res, 201, { ok: true });
    return true;
  }

  // PUT /api/cards/:id  (body: CardRecord)
  if (req.method === "PUT" && parts.length === 3) {
    const record = JSON.parse(await readBody(req)) as CardRecord;
    const ok = await Repository.updateCardInRepository(Card.fromRecord(record));
    json(res, ok ? 200 : 404, { ok });
    return true;
  }

  // DELETE /api/cards/:id
  if (req.method === "DELETE" && parts.length === 3) {
    const ok = await Repository.deleteCardFromRepository(decodeURIComponent(parts[2]));
    json(res, ok ? 200 : 404, { ok });
    return true;
  }

  json(res, 405, { error: "Method not allowed" });
  return true;
}
