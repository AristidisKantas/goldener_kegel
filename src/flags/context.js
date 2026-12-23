import { createContext } from "react";

// Defaults: everything closed until /api/config says otherwise.
export const FlagsContext = createContext({
  loaded: false,
  flags: { online_booking: false, admin_online_booking: false, customer_online_booking: false },
  rules: null,
  payment: null,
});
