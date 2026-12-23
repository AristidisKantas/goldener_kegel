import React, { useEffect, useState } from "react";
import { FlagsContext } from "./context";

const CLOSED = {
  loaded: true,
  flags: { online_booking: false, admin_online_booking: false, customer_online_booking: false },
  rules: null,
  payment: null,
};

// Loads the feature flags from the server. On a static host (no API) or on any error
// every booking feature simply stays closed.
export const FlagsProvider = ({ children }) => {
  const [state, setState] = useState({ ...CLOSED, loaded: false });

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    fetch("/api/config", { signal: controller.signal })
      .then((res) => {
        const type = res.headers.get("content-type") || "";
        if (!res.ok || !type.includes("application/json")) throw new Error("no api");
        return res.json();
      })
      .then((data) => {
        if (!data || typeof data.flags !== "object") throw new Error("bad config");
        setState({
          loaded: true,
          flags: {
            online_booking: data.flags.online_booking === true,
            admin_online_booking: data.flags.admin_online_booking === true,
            customer_online_booking: data.flags.customer_online_booking === true,
          },
          rules: data.rules ?? null,
          payment: data.payment ?? null,
        });
      })
      .catch(() => setState(CLOSED))
      .finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return <FlagsContext.Provider value={state}>{children}</FlagsContext.Provider>;
};
