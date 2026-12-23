import { useContext } from "react";
import { FlagsContext } from "./context";

export const useFlags = () => useContext(FlagsContext);
