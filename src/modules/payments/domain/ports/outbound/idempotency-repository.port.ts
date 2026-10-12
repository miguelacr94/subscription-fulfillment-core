export interface IdempotencyRecord {
  readonly key: string;
  readonly scope: string;
  readonly responseStatusCode: number;
  readonly responseBody: string;
  readonly createdAt: Date;
  readonly expiresAt: Date;
}

export interface IdempotencyRepositoryPort {
  findKey(key: string, scope: string): Promise<IdempotencyRecord | null>;
  saveKey(record: IdempotencyRecord): Promise<void>;
}
