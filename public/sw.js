// Service Worker für Push-Benachrichtigungen der Function Concept - Facebook Lead Software.
self.addEventListener("push", (event) => {
  let data = { title: "Function Concept - Facebook Lead Software", body: "", url: "/dashboard" };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }
  event.waitUntil(
    Promise.all([self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/favicon.ico",
      tag: data.tag,
      data: { url: data.url },
      requireInteraction: true,
    }), typeof data.tag === "string" && data.tag.startsWith("lead-") ? self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => clients.forEach(client => client.postMessage({ type: "PAULA_LEAD_ARRIVED" }))) : Promise.resolve()]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/dashboard", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
