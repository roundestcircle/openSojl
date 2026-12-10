import { useState } from "react";

/**
 * Target of a popup menu (e.g. the row a long-press menu belongs to). Closing
 * keeps the target, so the menu does not empty while it fades out.
 */
export function useMenuTarget<T>() {
  const [state, setState] = useState<{ target: T | null; open: boolean }>({
    target: null,
    open: false,
  });
  return {
    target: state.target,
    open: state.open,
    show: (target: T) => setState({ target, open: true }),
    close: () => setState((s) => ({ ...s, open: false })),
  };
}
