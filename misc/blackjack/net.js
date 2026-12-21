// The multiplayer server's blackjack tables, over one WebSocket. The first
// message picks the room (solo, quick, host, join, race); after that the
// server sends `state`, `you`, `emote` and `end`.
function endpoint() {
  let base;
  try {
    base = localStorage.getItem("gms-mp-base");
  } catch {}
  base ||=
    (location.protocol === "https:" ? "wss://" : "ws://") +
    location.host +
    "/api/mp";
  return base.replace(/\/+$/, "") + "/blackjack/ws";
}

const OFFLINE = "The line is down. Try again in a moment.";

// Opens a table. `on(message)` gets every message but `end`, which goes to
// `ended(text)` once, whether the server sent it or the socket dropped.
export function connect(first, on, ended) {
  let ws = null,
    joined = false,
    done = false,
    timer;
  const finish = (text) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    const old = ws;
    ws = null;
    try {
      old?.close();
    } catch {}
    ended(text);
  };
  const send = (m) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
  };
  try {
    const socket = new WebSocket(endpoint());
    ws = socket;
    timer = setTimeout(() => finish(OFFLINE), 10000);
    socket.onopen = () => send(first);
    socket.onclose = () => {
      if (ws === socket)
        finish(joined ? "The connection to the table was lost." : OFFLINE);
    };
    socket.onmessage = (event) => {
      if (ws !== socket) return;
      let m;
      try {
        m = JSON.parse(event.data);
      } catch {
        return;
      }
      if (m.t === "end") return finish(m.message || "The table closed.");
      if (m.t === "state") {
        joined = true;
        clearTimeout(timer);
      }
      on(m);
    };
  } catch {
    setTimeout(() => finish(OFFLINE));
  }
  return {
    send,
    close() {
      send({ t: "leave" });
      done = true;
      clearTimeout(timer);
      const old = ws;
      ws = null;
      setTimeout(() => {
        try {
          old?.close();
        } catch {}
      }, 50);
    },
  };
}
