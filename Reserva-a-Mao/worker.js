chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);
});

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  const windowId = sender.tab?.windowId;
  if (message.type !== "reservation" || windowId == null || windowId < 0 ||
      !sender.url?.startsWith("https://hotels.cloudbeds.com/")) return;
  if (message.open) chrome.sidePanel.open({ windowId }).catch(() => {});
  const reservation = { ...message.reservation, viewedAt: Date.now() };
  Promise.all([
    chrome.storage.session.set({ ["reservation:" + windowId]: reservation }),
    chrome.storage.local.set({ ["history:" + reservation.id]: reservation })
  ]).then(() => respond(true), () => respond(false));
  return true;
});

chrome.windows.onRemoved.addListener(windowId => {
  chrome.storage.session.remove("reservation:" + windowId).catch(console.error);
});
