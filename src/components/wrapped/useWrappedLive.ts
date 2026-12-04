"use client";

import { useEffect, useState } from "react";
import PartySocket from "partysocket";
import { partyHost, useAway } from "@/components/league/drive/useDrivePresence";

// The Wrapped live room (party/wrapped.ts): players join as viewers of a login,
// the landing watches without being counted.

type Msg = { t: "live"; n: number; now: string[] } | { t: "just"; login: string };

/** Puts this open Wrapped player in the live count. Lets go after a minute in the background. */
export function useWrappedViewer(login: string) {
  const away = useAway();
  useEffect(() => {
    if (away) return;
    const ws = new PartySocket({ host: partyHost(), party: "wrapped-live", room: "main", query: { login } });
    return () => ws.close();
  }, [login, away]);
}

export interface WrappedLive {
  /** Viewers in a Wrapped right now; null until the room answers (or when it can't be reached). */
  n: number | null;
  /** Logins being watched right now. */
  now: string[];
  /** Logins that just opened, newest first, while this page is open. */
  just: string[];
}

/** What the landing shows: how many are unwrapping right now and who just opened. */
export function useWrappedLive(): WrappedLive {
  const away = useAway();
  const [live, setLive] = useState<WrappedLive>({ n: null, now: [], just: [] });
  useEffect(() => {
    if (away) return;
    const ws = new PartySocket({ host: partyHost(), party: "wrapped-live", room: "main", query: { watch: "1" } });
    ws.addEventListener("message", (e: MessageEvent) => {
      let m: Msg;
      try {
        m = JSON.parse(e.data as string) as Msg;
      } catch {
        return;
      }
      if (m.t === "live") setLive((l) => ({ ...l, n: m.n, now: m.now }));
      else if (m.t === "just") setLive((l) => ({ ...l, just: [m.login, ...l.just.filter((x) => x !== m.login)].slice(0, 24) }));
    });
    return () => ws.close();
  }, [away]);
  return live;
}
