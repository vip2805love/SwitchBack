// Only the newest request is allowed to update the UI. Starting a new
// run aborts the previous one, and its result is dropped even if it
// still resolves late (the API delays 1-char searches by 900ms on purpose).
export class LatestRequestRunner {
  private sequence = 0;
  private controller: AbortController | null = null;

  async run<T>(task: (signal: AbortSignal) => Promise<T>): Promise<T | null> {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;
    const mySequence = ++this.sequence;

    try {
      const result = await task(controller.signal);
      return mySequence === this.sequence ? result : null;
    } catch (error) {
      if (mySequence !== this.sequence) return null;
      // aborted by a newer run - not a real failure
      if (controller.signal.aborted) return null;
      throw error;
    }
  }

  cancel(): void {
    this.controller?.abort();
    this.sequence += 1;
  }
}
