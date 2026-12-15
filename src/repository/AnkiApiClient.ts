// Browser-safe client for the repository API. Never imports node:fs.
// All persistence is performed by the server (see server/server.ts).
import { Card, type CardRecord } from "../model/Card.ts";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`Repository API error ${response.status}: ${await response.text()}`);
  }
  return response.json() as Promise<T>;
}

function send(url: string, method: string, body: unknown): Promise<unknown> {
  return request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export const AnkiApiClient = {
  async getCards(): Promise<Card[]> {
    const records = await request<CardRecord[]>("/api/cards");
    return records.map((record) => Card.fromRecord(record));
  },

  async addCards(cards: Card[]): Promise<void> {
    if (cards.length === 0) return;
    await send("/api/cards", "POST", cards.map((card) => card.toRecord()));
  },

  async addCard(card: Card): Promise<void> {
    await send("/api/cards", "POST", [card.toRecord()]);
  },

  async updateCard(card: Card): Promise<void> {
    await send(`/api/cards/${encodeURIComponent(card.id)}`, "PUT", card.toRecord());
  },

  async deleteCard(id: string): Promise<void> {
    await request(`/api/cards/${encodeURIComponent(id)}`, { method: "DELETE" });
  },
};
