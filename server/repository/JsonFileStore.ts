import { existsSync, readFileSync, writeFileSync } from "node:fs";

export class JsonFileStore<T> {
  private writeQueue: Promise<unknown> = Promise.resolve();

  private path: string;
  constructor(path: string) {
    this.path = path;
  }

  private enqueue<R>(task: () => Promise<R> | R): Promise<R> {
    const result = this.writeQueue.then(task, task);
    this.writeQueue = result.catch(() => undefined);
    return result;
  }

  private readRaw(): T[] {
    if (!existsSync(this.path)) writeFileSync(this.path, "[]", "utf-8");
    return JSON.parse(readFileSync(this.path, "utf-8")) as T[];
  }

  private writeRaw(records: T[]): void {
    writeFileSync(this.path, JSON.stringify(records, null, 2), "utf-8");
  }

  public async read(): Promise<T[]> {
    return this.readRaw();
  }

  public async update<R>(mutate: (records: T[]) => R | Promise<R>): Promise<R> {
    return this.enqueue(async () => {
      const records = this.readRaw();
      const result = await mutate(records);
      this.writeRaw(records);
      return result;
    });
  }
}
