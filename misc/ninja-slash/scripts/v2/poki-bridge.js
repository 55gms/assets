// Calls the Unity build makes into its Poki bridge, answered through the
// stand-in PokiSDK (poki-sdk.js). window.unityGame is set by the page once
// createUnityInstance has resolved.
(() => {
  let bridge;
  const send = (method, arg) => {
    window.unityGame.SendMessage(bridge, method, arg === undefined ? "" : arg);
  };
  window.pokiReady = true;
  window.initPokiBridge = function init(name) {
    bridge = name;
    if (!window.unityGame) {
      setTimeout(() => init(name), 100);
      return;
    }
    send("ready");
  };
  window.commercialBreak = () => {
    PokiSDK.commercialBreak().then(() => send("commercialBreakCompleted"));
  };
  window.rewardedBreak = (...args) => {
    PokiSDK.rewardedBreak(...args).then((rewarded) =>
      send("rewardedBreakCompleted", String(rewarded)),
    );
  };
  window.shareableURL = (params) => {
    PokiSDK.shareableURL(params)
      .then((url) => send("shareableURLResolved", url))
      .catch(() => send("shareableURLRejected"));
  };
  window.getUser = () => {
    PokiSDK.getUser()
      .then((user) => send("getUserResolved", JSON.stringify(user || {})))
      .catch(() => send("getUserRejected"));
  };
  window.getToken = () => {
    PokiSDK.getToken()
      .then((token) => send("getTokenResolved", token || ""))
      .catch(() => send("getTokenRejected"));
  };
  window.login = () => {
    PokiSDK.login()
      .then(() => send("loginResolved"))
      .catch(() => send("loginRejected"));
  };
})();
