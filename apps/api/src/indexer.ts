import { config } from "./config";
import { syncActiveEscrows } from "./services/escrow";

export function startIndexer(): () => void {
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await syncActiveEscrows();
    } catch (error) {
      console.error("[indexer]", error);
    } finally {
      running = false;
    }
  };

  const timer = setInterval(tick, config.indexerIntervalMs);
  return () => clearInterval(timer);
}
