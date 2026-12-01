let lastSignature = "";

function capture(open = false, previousSignature) {
  const boxes = [...document.querySelectorAll(".tooltipster-box .slot-reservation")];
  const box = boxes.reverse().find(element => element.getClientRects().length &&
    getComputedStyle(element).visibility === "visible");
  const reservation = box && readReservation(box);
  if (!reservation) {
    lastSignature = "";
    return;
  }
  const signature = JSON.stringify(reservation);
  open ||= previousSignature !== undefined && signature !== previousSignature;
  if (open || signature !== lastSignature) {
    lastSignature = signature;
    chrome.runtime.sendMessage({ type: "reservation", reservation, open })
      .then(saved => { if (!saved && lastSignature === signature) lastSignature = ""; })
      .catch(() => { if (lastSignature === signature) lastSignature = ""; });
  }
  if (box.querySelector("[data-reserva-a-mao-open]")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.reservaAMaoOpen = "";
  button.textContent = "Abrir Reserva à Mão";
  button.style.margin = "6px 10px";
  button.addEventListener("click", event => {
    event.stopPropagation();
    if (event.isTrusted) capture(true);
  });
  box.append(button);
}

document.addEventListener("click", event => {
  if (!event.isTrusted || !(event.target instanceof Element)) return;
  const details = event.target.closest('[data-calendar-action="go_reservation"]');
  if (details) capture(true);
  const before = lastSignature;
  queueMicrotask(() => capture(false, before));
}, true);

new MutationObserver(() => capture()).observe(document.body, {
  subtree: true, childList: true, characterData: true, attributes: true,
  attributeFilter: ["class", "style", "hidden", "aria-hidden"]
});
capture();

