"use client";

import { useEffect } from "react";
import { getMe } from "@/lib/wrapped-me";
import { arrival, rememberLang, track, type WrappedEvent } from "@/lib/wrapped-track";

/** Sends one Wrapped event when a server-rendered page shows, with how the visitor arrived. */
export default function TrackView({ event, props = {} }: { event: WrappedEvent; props?: Record<string, unknown> }) {
  useEffect(() => {
    if (typeof props.lang === "string") rememberLang(props.lang);
    track(event, { ...props, has_me: !!getMe(), ...arrival() });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
