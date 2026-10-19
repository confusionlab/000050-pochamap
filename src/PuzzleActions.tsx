import { createContext, useContext, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";

const ActionHost = createContext<HTMLSpanElement | null>(null);

export function PuzzleActions({ children, controls }: { children: ReactNode; controls: ReactNode }) {
  const [host, setHost] = useState<HTMLSpanElement | null>(null);
  return <ActionHost.Provider value={host}>
    {children}
    <div className="modal-footer">
      {controls}
      <span className="puzzle-submit" ref={setHost} />
    </div>
  </ActionHost.Provider>;
}

// Keep the game's answer state and validation together while showing its action
// beside the shared puzzle controls.
export function CheckAnswer(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const host = useContext(ActionHost);
  const button = <button type="button" {...props} />;
  return host ? createPortal(button, host) : button;
}
