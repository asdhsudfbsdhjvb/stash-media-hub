if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        console.log("Stash SW registered:", registration.scope);
      })
      .catch((error) => {
        console.log("Stash SW registration failed:", error);
      });
  });
}
