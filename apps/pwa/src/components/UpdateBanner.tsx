import { useEffect, useState } from "react";
import { applyAppUpdate, getUpdateState, subscribeUpdateState, type UpdateState } from "../lib/updates";
import { Icon } from "./Icon";

export function useUpdateState(): UpdateState {
  const [state, setState] = useState<UpdateState>(() => getUpdateState());
  useEffect(() => subscribeUpdateState(setState), []);
  return state;
}

export function UpdateBanner() {
  const state = useUpdateState();
  if (state !== "available") return null;
  return (
    <div className="update-banner" role="status">
      <span className="update-dot" aria-hidden="true" />
      <span className="update-text">New version of Pocket is ready</span>
      <button type="button" className="update-btn" onClick={() => applyAppUpdate()}>
        <Icon name="refresh" size={15} />
        Refresh
      </button>
    </div>
  );
}
