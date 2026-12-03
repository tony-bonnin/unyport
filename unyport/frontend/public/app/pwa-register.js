(() => {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js?v=unyport-25", { updateViaCache: "none" })
      .then((registration) => registration.update())
      .catch(() => {});
  });
})();
