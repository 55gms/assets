// The WebSocket to the multiplayer server's pool tables: head-to-head
// (quick, host, join), Winner Stays (stays) and, for accounts, matches
// against a league rival (rival), which the server plays.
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

// receive(m) gets every table message; offline() runs when a match ends;
// token() resolves to an account token or null; fallback(request) is
// offered when a rival match can't reach the server.
export function setupOnline(receive, offline, { token, fallback }) {
  let socket, timeout, seq, seat, kind;

  function options(message, waiting = false) {
    $("notice").textContent = message;
    $("options").hidden = waiting;
    $("invite").hidden = true;
    $("offline").hidden = true;
    $("cancel").textContent = waiting ? "Cancel" : "Back";
  }

  function leave() {
    clearTimeout(timeout);
    const previous = socket;
    socket = null;
    if (previous?.readyState === WebSocket.OPEN)
      try {
        previous.send(JSON.stringify({ t: "leave" }));
      } catch {}
    previous?.close();
    kind = undefined;
    if (seat !== undefined) {
      seat = undefined;
      offline();
    }
  }

  function open(message = "Find an opponent, hold a table, or share a code.") {
    $("game").close();
    $("onlineTitle").textContent = "Play online";
    options(message);
    if (!lobby.open) lobby.showModal();
  }

  async function connect(request, title = "Play online") {
    $("game").close();
    $("onlineTitle").textContent = title;
    if (!lobby.open) lobby.showModal();
    options(request.t === "rival" ? "Walking to the room…" : "Connecting…", true);
    const ticket = await token();
    if (!lobby.open) return;
    if (request.t === "rival" && !ticket)
      return failed(request, "Your account didn't answer.");
    if (ticket) request = { ...request, token: ticket };
    let ws;
    try {
      ws = new WebSocket(endpoint());
    } catch {
      return failed(request, "Could not connect. Check your multiplayer address.");
    }
    socket = ws;
    kind = request.t;
    function ended(message) {
      if (socket !== ws) return;
      const was = seat;
      leave();
      if (was === undefined) failed(request, message);
      else open(message);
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
      let m;
      try {
        m = JSON.parse(event.data);
      } catch {
        return;
      }
      clearTimeout(timeout);
      if (m.t === "end") return ended(m.message);
      if (m.t === "waiting") {
        const stays = kind === "stays";
        options(
          m.code
            ? stays
              ? "Share this code. The table opens when a second player sits down."
              : "Share this code with a friend. Waiting for them to join…"
            : stays
              ? "Holding a stool at the Winner Stays table. Waiting for a challenger…"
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
        seat = Number.isInteger(m.you) ? m.you : m.seat;
        seq = m.seq;
        if (lobby.open) {
          lobby.close();
          $("table").focus({ preventScroll: true });
        }
      }
      receive(m);
    };
  }

  // A rival match that can't reach the server may still be played here,
  // for nothing: the server decides everything that pays.
  function failed(request, message) {
    socket = null;
    kind = undefined;
    if (!lobby.open) lobby.showModal();
    if (request.t === "rival") {
      options(message + " You can play here, but the win won't pay.");
      $("options").hidden = true;
      $("offline").hidden = false;
      $("offline").onclick = () => {
        lobby.close();
        fallback(request);
      };
    } else options(message);
  }

  $("online").onclick = () => (seat === undefined ? open() : $("menu").click());
  $("playOnline").onclick = () => open();
  $("leave").onclick = leave;
  $("quick").onclick = () => connect({ t: "quick" });
  $("host").onclick = () => connect({ t: "host" });
  $("stays").onclick = () => connect({ t: "stays" }, "Winner Stays");
  $("staysHost").onclick = () =>
    connect({ t: "stays", host: true }, "Winner Stays");
  const code = () => $("code").value.trim().toUpperCase();
  $("join").onsubmit = (e) => {
    e.preventDefault();
    // The submitter says which kind of table the code is for.
    if (e.submitter?.id === "joinStays")
      connect({ t: "stays", code: code() }, "Winner Stays");
    else connect({ t: "join", code: code() });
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
    connect,
    leave,
    get active() {
      return seat !== undefined;
    },
    // Your seat, or -1 while watching from the Winner Stays queue.
    get seat() {
      return seat;
    },
    // The first message's type: quick, host, join, stays or rival.
    get kind() {
      return kind;
    },
    send(t, fields = {}) {
      if (socket?.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify({ t, seq, ...fields }));
    },
  };
}
