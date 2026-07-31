import type { CanvasNodeData } from "@larpius/contracts";
import { createContext, useContext } from "react";
import type { ResolvedInput } from "@/features/canvas/context-resolver";

type CanvasActions = {
  inputsFor: (nodeId: string) => ResolvedInput[];
  updateNode: (nodeId: string, patch: Partial<CanvasNodeData>) => void;
  runNode: (nodeId: string) => void;
};

export const CanvasActionsContext = createContext<CanvasActions | undefined>(undefined);

export function useCanvasActions() {
  return useContext(CanvasActionsContext);
}
