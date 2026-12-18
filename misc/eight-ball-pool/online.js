const $ = (id) => document.getElementById(id);
const lobby = $("lobby");

function endpoint() {
  let base;
  try {
    base = localStorage.getItem("gms-mp-base");
  } catch {}
  base ||=
    (location.protocol === "https:" ? "wss://" : "ws://") +
    location.host +
    "/api/mp";
  return base.replace(/\/+$/, "") + "/pool/ws";
}

export function setupOnline(receive, offline) {
  let socket, timeout, seq, seat;

  function options(message, waiting = false) {
    $("notice").textContent = message;
    $("options").hidden = waiting;
    $("invite").hidden = true;
    $("cancel").textContent = waiting ? "Cancel search" : "Back";
  }

  function leave() {
    clearTimeout(timeout);
    const previous = socket;
    socket = null;
    previous?.close();
    if (seat !== undefined) {
      seat = undefined;
      offline();
    }
  }

  function open(message = "Find an opponent or share a table code.") {
    $("game").close();
    options(message);
    if (!lobby.open) lobby.showModal();
  }

  function connect(request) {
    options("Connecting…", true);
    let ws;
    try {
      ws = new WebSocket(endpoint());
    } catch {
      options("Could not connect. Check your multiplayer address.");
      return;
    }
    socket = ws;
    function ended(message) {
      if (socket !== ws) return;
      leave();
      open(message);
    }
    const unavailable =
      "Online play is unavailable. Try again or play on this device.";
    timeout = setTimeout(() => ended(unavailable), 10000);
    ws.onclose = () =>
      ended(seat === undefined ? unavailable : "Lost connection to the table.");
    ws.onopen = () => {
      if (socket === ws) ws.send(JSON.stringify(request));
    };
    ws.onmessage = (event) => {
      if (socket !== ws) return;
      const m = JSON.parse(event.data);
      clearTimeout(timeout);
      if (m.t === "end") return ended(m.message);
      if (m.t === "waiting") {
        options(
          m.code
            ? "Share this code with a friend. Waiting for them to join…"
            : "Looking for another player…",
          true,
        );
        if (m.code) {
          $("room").textContent = m.code;
          $("invite").hidden = false;
          $("copy").textContent = "Copy code";
          $("cancel").textContent = "Close table";
        }
        return;
      }
      if (m.t === "state") {
        seat = m.seat;
        seq = m.seq;
        if (lobby.open) {
          lobby.close();
          $("table").focus({ preventScroll: true });
        }
      }
      receive(m);
    };
  }

  $("online").onclick = () => (seat === undefined ? open() : $("menu").click());
  $("playOnline").onclick = () => open();
  $("leave").onclick = leave;
  $("quick").onclick = () => connect({ t: "quick" });
  $("host").onclick = () => connect({ t: "host" });
  $("join").onsubmit = (e) => {
    e.preventDefault();
    connect({ t: "join", code: $("code").value.trim().toUpperCase() });
  };
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("room").textContent);
      $("copy").textContent = "Copied";
    } catch {
      window.getSelection().selectAllChildren($("room"));
      $("copy").textContent = "Select and copy the code";
    }
  };
  $("cancel").onclick = () => {
    leave();
    lobby.close();
  };
  lobby.oncancel = leave;
  window.addEventListener("pagehide", leave);

  return {
    get active() {
      return seat !== undefined;
    },
    get seat() {
      return seat;
    },
    send(t, fields = {}) {
      if (socket?.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify({ t, seq, ...fields }));
    },
  };
}
