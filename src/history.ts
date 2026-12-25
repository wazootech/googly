/** History remembers past values, for undo and redo. */
export class History<T> {
  #past: T[] = [];
  #future: T[] = [];

  /** Starts with the current value. */
  constructor(private current: T) {}

  /** Records a new value. Recording the current value again does nothing. */
  record(value: T): void {
    if (JSON.stringify(value) === JSON.stringify(this.current)) return;
    this.#past.push(this.current);
    this.#future = [];
    this.current = value;
  }

  /** Steps back and returns the value there. */
  undo(): T {
    const value = this.#past.pop();
    if (value === undefined) return this.current;
    this.#future.push(this.current);
    return (this.current = value);
  }

  /** Steps forward again and returns the value there. */
  redo(): T {
    const value = this.#future.pop();
    if (value === undefined) return this.current;
    this.#past.push(this.current);
    return (this.current = value);
  }

  /** Whether there is something to undo. */
  get canUndo(): boolean {
    return this.#past.length > 0;
  }

  /** Whether there is something to redo. */
  get canRedo(): boolean {
    return this.#future.length > 0;
  }
}
