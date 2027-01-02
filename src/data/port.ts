import type { Data } from "../domain/model";
// A port captures one validated snapshot and its optimistic revision. Sharing it
// across features prevents restore and editor writes from bypassing that check.
export type Port = {
  latest?: () => Port;
  data: Data;
  today: () => string;
  commit: (data: Data, strict?: boolean) => Promise<void>;
};
