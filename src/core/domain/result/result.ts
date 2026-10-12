export class Result<T, E = Error> {
  private constructor(
    public readonly isSuccess: boolean,
    public readonly error: E | null,
    private readonly _value: T | null,
  ) {
    if (isSuccess && error !== null) {
      throw new Error('InvalidOperation: A result cannot be successful and contain an error.');
    }
    if (!isSuccess && error === null) {
      throw new Error('InvalidOperation: A failing result must contain an error.');
    }
    Object.freeze(this);
  }

  public getValue(): T {
    if (!this.isSuccess || this._value === null) {
      throw new Error("Can't retrieve the value from a failed result.");
    }
    return this._value;
  }

  public static ok<U>(value: U): Result<U, never> {
    return new Result<U, never>(true, null, value);
  }

  public static fail<F>(error: F): Result<never, F> {
    return new Result<never, F>(false, error, null);
  }
}
