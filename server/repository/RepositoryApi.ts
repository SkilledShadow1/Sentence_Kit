// HTTP request handling for the repository. Lives next to Repository so the
// persistence layer and its API stay together. Node-only (never import in browser).
import type { IncomingMessage, ServerResponse } from "node:http";
import { Card, type CardRecord } from "../../src/model/Card.ts";
import { Component, type ComponentRecord } from "../../src/model/Component.ts";
import { CardRepository, ComponentRepository } from "./Repository.ts";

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
    const cards = await CardRepository.readFromRepository();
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
    await CardRepository.addMutlipleToRepository(records.map((r) => Card.fromRecord(r)));
    json(res, 201, { ok: true });
    return true;
  }

  // PUT /api/cards/:id  (body: CardRecord)
  if (req.method === "PUT" && parts.length === 3) {
    const record = JSON.parse(await readBody(req)) as CardRecord;
    const ok = await CardRepository.updateCardInRepository(Card.fromRecord(record));
    json(res, ok ? 200 : 404, { ok });
    return true;
  }

  // DELETE /api/cards/:id
  if (req.method === "DELETE" && parts.length === 3) {
    const ok = await CardRepository.removeFromRepository(decodeURIComponent(parts[2]));
    json(res, ok ? 200 : 404, { ok });
    return true;
  }

  json(res, 405, { error: "Method not allowed" });
  return true;
}

/**
 * Respond to any `/api/components` request. Same shape as `/api/cards` above,
 * just backed by ComponentRepository instead of CardRepository.
 * @returns true if the request matched and a response was sent.
 */
export async function handleComponentRequest(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<boolean> {
  const parts = (req.url ?? "").split("/").filter(Boolean);
  if (parts[0] !== "api" || parts[1] !== "components") return false;

  // GET /api/components
  if (req.method === "GET" && parts.length === 2) {
    const components = await ComponentRepository.readFromRepository();
    json(
      res,
      200,
      components.map((component) => component.toRecord()),
    );
    return true;
  }

  // POST /api/components  (body: ComponentRecord[])
  if (req.method === "POST" && parts.length === 2) {
    const records = JSON.parse(await readBody(req)) as ComponentRecord[];
    await ComponentRepository.addMutlipleToRepository(records.map((r) => Component.fromRecord(r)));
    json(res, 201, { ok: true });
    return true;
  }

  // PUT /api/components/:id  (body: ComponentRecord)
  if (req.method === "PUT" && parts.length === 3) {
    const record = JSON.parse(await readBody(req)) as ComponentRecord;
    const ok = await ComponentRepository.updateComponentInRepository(Component.fromRecord(record));
    json(res, ok ? 200 : 404, { ok });
    return true;
  }

  // DELETE /api/components/:id
  if (req.method === "DELETE" && parts.length === 3) {
    const ok = await ComponentRepository.removeFromRepository(decodeURIComponent(parts[2]));
    json(res, ok ? 200 : 404, { ok });
    return true;
  }

  json(res, 405, { error: "Method not allowed" });
  return true;
}
