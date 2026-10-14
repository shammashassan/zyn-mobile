/**
 * Pass-through helper retained for backward compatibility with file/printer/image dialogs.
 * App-wide lock has been retired in favor of screen-level Cashier Mode & Master Owner PIN protection.
 */
export async function withLockSuppression<T>(action: () => Promise<T>): Promise<T> {
  return action();
}
