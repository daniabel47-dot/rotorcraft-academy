// Rotorcraft Academy Device Notification Service Worker
// Handles native OS/device notification click routing & window focus without intercepting network requests.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = typeof data.targetUrl === "string" && data.targetUrl ? data.targetUrl : "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.focus();
          try {
            client.postMessage({
              type: "ROTORCRAFT_NOTIFICATION_CLICK",
              payload: data,
            });
          } catch {}
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
