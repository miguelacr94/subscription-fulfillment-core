import { Result } from './result';

describe('Result Domain Pattern', () => {
  it('should create a successful result with value', () => {
    const res = Result.ok<string>('test_value');
    expect(res.isSuccess).toBe(true);
    expect(res.error).toBeNull();
    expect(res.getValue()).toBe('test_value');
  });

  it('should create a failing result with error', () => {
    const error = new Error('Test error');
    const res = Result.fail<Error>(error);
    expect(res.isSuccess).toBe(false);
    expect(res.error).toBe(error);
    expect(() => res.getValue()).toThrow("Can't retrieve the value from a failed result.");
  });
});
