function readReservation(box) {
  const clean = (text) => (text || "").replace(/\s+/g, " ").trim();
  const title = clean(box.querySelector(".slot-tt-title")?.textContent);
  const name = title.split(/\s+[-–—]\s+/)[0];
  const id = [...box.querySelectorAll(".slot-tt-head .slot-tt-info div")]
    .filter(element => !element.children.length)
    .map(element => clean(element.textContent))
    .find(text => /^\d+$/.test(text));
  const values = new Map([...box.querySelectorAll(".slot-tt-body .c-tt-common p.bold")]
    .map(label => [clean(label.textContent).toLowerCase(), clean(label.nextElementSibling?.textContent)]));
  const dates = values.get("check-in / out")?.match(/^(\d{2}\/\d{2}\/\d{4})\s*[-–—]\s*(\d{2}\/\d{2}\/\d{4})$/);
  const total = values.get("total geral");
  if (!name || !id || !dates || !total) return null;
  const channelId = values.get("expedia id") || "";
  return { name, id, total, checkIn: dates[1], checkOut: dates[2], channelId };
}
