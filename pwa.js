(function () {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", function () {
    navigator.serviceWorker
      .register("/service-worker.js", { scope: "/" })
      .then(function (registration) {
        console.log("TypeDesk PWA ready:", registration.scope);
      })
      .catch(function (error) {
        console.error("TypeDesk PWA registration failed:", error);
      });
  });
})();
