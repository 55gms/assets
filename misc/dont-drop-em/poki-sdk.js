// Stand-in for the Poki SDK: the game calls these, nothing is shown.
// No reward without an ad: 55GMS Ads' SDK (sdk.min.js) replaces rewardedBreak.
(() => {
  const done = (value) => () => Promise.resolve(value);
  const noop = () => {};
  window.PokiSDK = new Proxy(
    {
      init: done(),
      commercialBreak: done(),
      rewardedBreak: done(false),
      displayAd: noop,
      destroyAd: noop,
      getURLParam: () => "",
      shareableURL: done(""),
      isAdBlocked: () => false,
      getLanguage: () => "en",
    },
    {
      // Not a thenable: the game awaits window.PokiSDK itself.
      get: (sdk, name) =>
        name === "then" ? undefined : name in sdk ? sdk[name] : noop,
    },
  );
})();
