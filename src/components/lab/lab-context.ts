import { createContext, useContext } from "react";
import type { LabMeta } from "@/lib/labs/types";

/** The lab on screen, in the reader's language, for parts of a scene that need its controls. */
export const LabContext = createContext<LabMeta | null>(null);
export const useCurrentLab = () => useContext(LabContext);
