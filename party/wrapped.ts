import { PartyRoom, type Connection, type ConnectionContext } from "./room";

// ─── Wrapped live ───────────────────────────────────────────
// One room ("main"). Every open Wrapped player joins as a viewer with the login
// it plays (?login=); the landing joins as a watcher (?watch=1) and isn't
// counted. Everyone gets how many viewers are in and which Wrappeds they're
// watching, plus a "just" note when a new player opens, so the landing shows the
// devs unwrapping right now. GitHub logins are public; nothing else is shared.

const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const SHOWN = 12;

interface Seat {
  login: string | null; // null = a watcher
}

export type WrappedLiveMsg = { t: "live"; n: number; now: string[] } | { t: "just"; login: string };

export class WrappedLiveServer extends PartyRoom {
  static options = { hibernate: true };

  onConnect(conn: Connection<Seat>, ctx: ConnectionContext) {
    const q = new URL(ctx.request.url).searchParams;
    const raw = q.get("login") ?? "";
    const login = q.get("watch") !== "1" && LOGIN.test(raw) ? raw.toLowerCase() : null;
    conn.setState({ login });
    conn.send(JSON.stringify(this.snapshot()));
    if (login) {
      this.room.broadcast(JSON.stringify({ t: "just", login } satisfies WrappedLiveMsg));
      this.publish();
    }
  }

  onClose(conn: Connection<Seat>) {
    if (conn.state?.login) this.publish(conn.id);
  }

  onError(conn: Connection<Seat>) {
    if (conn.state?.login) this.publish(conn.id);
  }

  private snapshot(without?: string): WrappedLiveMsg {
    let n = 0;
    const now: string[] = [];
    for (const c of this.room.getConnections() as Iterable<Connection<Seat>>) {
      if (c.id === without || !c.state?.login) continue;
      n++;
      if (now.length < SHOWN && !now.includes(c.state.login)) now.push(c.state.login);
    }
    return { t: "live", n, now };
  }

  private publish(without?: string) {
    this.room.broadcast(JSON.stringify(this.snapshot(without)));
  }
}
