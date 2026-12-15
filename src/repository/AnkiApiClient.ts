// Browser-safe client for the repository API. Never imports node:fs.
// All persistence is performed by the server (see server/server.ts).
import { Card, type CardRecord } from "../model/Card.ts";
import { Component, type ComponentRecord } from "../model/Component.ts";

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

/**
 * Generic REST client for one `/api/<resource>` endpoint backed by a
 * FileRepository on the server (see server/repository/RepositoryApi.ts).
 * Give it how to convert between the wire record (`TRecord`) and the
 * in-memory model (`TModel`), and it provides read/add/update/delete.
 */
function createApiClient<TRecord, TModel extends { id: string }>(
  resource: string,
  toModel: (record: TRecord) => TModel,
  toRecord: (model: TModel) => TRecord,
) {
  const basePath = `/api/${resource}`;

  return {
    async getAll(): Promise<TModel[]> {
      const records = await request<TRecord[]>(basePath);
      return records.map(toModel);
    },

    async addMany(models: TModel[]): Promise<void> {
      if (models.length === 0) return;
      await send(basePath, "POST", models.map(toRecord));
    },

    async addOne(model: TModel): Promise<void> {
      await send(basePath, "POST", [toRecord(model)]);
    },

    async update(model: TModel): Promise<void> {
      await send(`${basePath}/${encodeURIComponent(model.id)}`, "PUT", toRecord(model));
    },

    async delete(id: string): Promise<void> {
      await request(`${basePath}/${encodeURIComponent(id)}`, { method: "DELETE" });
    },
  };
}

const cardClient = createApiClient<CardRecord, Card>(
  "cards",
  (record) => Card.fromRecord(record),
  (card) => card.toRecord(),
);

const componentClient = createApiClient<ComponentRecord, Component>(
  "components",
  (record) => Component.fromRecord(record),
  (component) => component.toRecord(),
);

export const AnkiApiClient = {
  getCards: cardClient.getAll,
  addCards: cardClient.addMany,
  addCard: cardClient.addOne,
  updateCard: cardClient.update,
  deleteCard: cardClient.delete,
};

export const ComponentApiClient = {
  getComponents: componentClient.getAll,
  addComponents: componentClient.addMany,
  addComponent: componentClient.addOne,
  updateComponent: componentClient.update,
  deleteComponent: componentClient.delete,
};
