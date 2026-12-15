// Node-only. Generic, reusable repository over one JSON-array file.
// Never import this from browser code.
import { JsonFileStore } from "./JsonFileStore.ts";

/**
 * A repository backed by one JSON file holding an array of `TRecord`.
 * Works for any model — give it how to convert between your stored record
 * shape (`TRecord`) and your in-memory model (`TModel`), and an `equals` for
 * duplicate detection, and it provides the CRUD surface Repository.ts used
 * to hand-roll just for Card: read all, add one, add many (skipping
 * duplicates), update by id, delete by id.
 *
 * Writes are serialized through {@link JsonFileStore}, so concurrent callers
 * (adding several records back to back, an import racing a startup sync,
 * etc.) can't clobber each other's writes.
 *
 * Example, for a second repository:
 * ```ts
 * const componentRepository = new FileRepository<ComponentRecord, Component>(
 *   "./server/repository/components.json",
 *   (record) => Component.fromRecord(record),
 *   (component) => component.toRecord(),
 *   (a, b) => a.id === b.id,
 * );
 * ```
 */
export class FileRepository<TRecord extends { id: string }, TModel extends { id: string }> {
  private readonly store: JsonFileStore<TRecord>;
  private readonly toModel: (record: TRecord) => TModel;
  private readonly toRecord: (model: TModel) => TRecord;
  private readonly equals: (a: TModel, b: TModel) => boolean;

  constructor(
    path: string,
    toModel: (record: TRecord) => TModel,
    toRecord: (model: TModel) => TRecord,
    equals: (a: TModel, b: TModel) => boolean,
  ) {
    this.store = new JsonFileStore<TRecord>(path);
    this.toModel = toModel;
    this.toRecord = toRecord;
    this.equals = equals;
  }

  /** All stored records, converted to models. */
  public async readAll(): Promise<TModel[]> {
    const records = await this.store.read();
    return records.map(this.toModel);
  }

  /** Add every model not already present (per `equals`). @returns the ones actually added. */
  public async addMany(models: TModel[]): Promise<TModel[]> {
    return this.store.update((records) => {
      const current = records.map(this.toModel);
      const added = models.filter(
        (model) => !current.some((existing) => this.equals(existing, model)),
      );
      records.push(...added.map(this.toRecord));
      return added;
    });
  }

  /** Add one model unless an equal one already exists. @returns whether it was added. */
  public async addOne(model: TModel): Promise<boolean> {
    return this.store.update((records) => {
      const current = records.map(this.toModel);
      if (current.some((existing) => this.equals(existing, model))) return false;
      records.push(this.toRecord(model));
      return true;
    });
  }

  /** Replace the record with this model's id. @returns whether a match was found. */
  public async update(model: TModel): Promise<boolean> {
    return this.store.update((records) => {
      const index = records.findIndex((record) => record.id === model.id);
      if (index === -1) return false;
      records[index] = this.toRecord(model);
      return true;
    });
  }

  /** Remove the record with this id. @returns whether a match was found. */
  public async delete(id: string): Promise<boolean> {
    return this.store.update((records) => {
      const index = records.findIndex((record) => record.id === id);
      if (index === -1) return false;
      records.splice(index, 1);
      return true;
    });
  }
}
