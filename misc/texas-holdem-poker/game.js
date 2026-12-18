// Where a game comes from: the multiplayer server, or a table in this page.
// Both hand `receive` the same state and take the same moves.
import { Table } from "./table.js";

function endpoint() {
  let base;
  try {
    base = localStorage.getItem("gms-mp-base");
  } catch {}
  base ||=
    (location.protocol === "https:" ? "wss://" : "ws://") +
    location.host +
    "/api/mp";
  return base.replace(/\/+$/, "") + "/poker/ws";
}

export function playOffline(receive) {
  const me = Table.player("You");
  const table = new Table({
    update: () => receive({ code: null, host: false, ...table.view(me) }),
  });
  table.join(me);
  return {
    online: false,
    act: (move) => table.act(me, move),
    rebuy: () => table.rebuy(me),
    setBots() {},
    stop: () => table.close(),
  };
}

export function playOnline(request, receive, ended) {
  const OFFLINE =
    "Online play is unavailable right now. You can still play the computer.";
  let ws;
  let turn;
  let joined = false;
  let timeout;

  function stop() {
    clearTimeout(timeout);
    const old = ws;
    ws = null;
    old?.close();
  }
  function end(message) {
    stop();
    ended(message);
  }
  const send = (message) => {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
  };

  try {
    const socket = new WebSocket(endpoint());
    ws = socket;
    timeout = setTimeout(() => end(OFFLINE), 10000);
    socket.onopen = () => send(request);
    socket.onclose = () => {
      if (ws === socket)
        end(joined ? "You lost connection to the table." : OFFLINE);
    };
    socket.onmessage = (event) => {
      if (ws !== socket) return;
      clearTimeout(timeout);
      const m = JSON.parse(event.data);
      if (m.t === "end") return end(m.message);
      if (m.t !== "state") return;
      joined = true;
      turn = m.turn;
      receive(m);
    };
  } catch {
    setTimeout(() => end(OFFLINE));
  }

  return {
    online: true,
    act: (move) => send({ t: "act", turn, ...move }),
    rebuy: () => send({ t: "rebuy" }),
    setBots: (on) => send({ t: "bots", on }),
    stop,
  };
}
