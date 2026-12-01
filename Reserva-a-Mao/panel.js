const current = document.querySelector("#current");
const empty = document.querySelector("#empty");
const status = document.querySelector("#status");
const history = document.querySelector("#history");
const historyEmpty = document.querySelector("#history-empty");
const search = document.querySelector("#search");
const entries = new Map();
const fields = [
  ["ID da reserva", "id"], ["Total Geral", "total"], ["Estadia", "stay"],
  ["ID da Expedia", "channelId"]
];

function node(tag, text) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  return element;
}

function copyButton(text, label, value) {
  const button = node("button", text);
  button.type = "button";
  button.setAttribute("aria-label", label);
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = "Copiado.";
    } catch {
      status.textContent = "Não foi possível copiar. Selecione o texto para copiar manualmente.";
    }
  });
  return button;
}

function reservationFields(reservation) {
  const stay = "Check-in: " + reservation.checkIn + " | Check-out: " + reservation.checkOut;
  const values = { ...reservation, stay };
  const list = node("dl");
  for (const [label, key] of fields) {
    if (!values[key]) continue;
    const row = node("div");
    row.className = "row";
    row.append(node("dt", label), node("dd", values[key]),
      copyButton("Copiar", "Copiar " + label, values[key]));
    list.append(row);
  }
  const fiscal = [...fields.slice(0, 2).map(([label, key]) => label + ": " + values[key]), stay].join("\n");
  const wrapper = node("div");
  wrapper.append(list, copyButton("Copiar dados fiscais", "Copiar ID, valor e datas", fiscal));
  return wrapper;
}

function renderCurrent(reservation) {
  current.replaceChildren();
  empty.hidden = Boolean(reservation);
  if (reservation) current.append(node("h2", reservation.name), reservationFields(reservation));
}

function normalize(text) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function renderHistory() {
  const expanded = new Set([...history.querySelectorAll("details[open]")].map(item => item.dataset.id));
  const term = normalize(search.value.trim());
  const visible = [...entries.values()]
    .filter(item => normalize(item.name + " " + item.id).includes(term))
    .sort((a, b) => b.viewedAt - a.viewedAt);
  history.replaceChildren(...visible.map(reservation => {
    const details = node("details");
    details.dataset.id = reservation.id;
    details.open = expanded.has(reservation.id);
    const summary = node("summary", reservation.name);
    summary.append(node("small", reservation.id + " · " + reservation.checkOut));
    const remove = node("button", "Apagar do histórico");
    remove.type = "button";
    remove.className = "remove";
    remove.addEventListener("click", async () => {
      if (!confirm("Apagar a reserva " + reservation.id + " do histórico?")) return;
      try {
        await chrome.storage.local.remove("history:" + reservation.id);
        status.textContent = "Reserva apagada do histórico.";
      } catch {
        status.textContent = "Não foi possível apagar a reserva.";
      }
    });
    details.append(summary, reservationFields(reservation), remove);
    return details;
  }));
  historyEmpty.textContent = visible.length ? "" : (term ? "Nenhuma reserva encontrada." : "Nenhuma reserva no histórico.");
}

search.addEventListener("input", renderHistory);

async function start() {
  const { id } = await chrome.windows.getCurrent();
  const key = "reservation:" + id;
  const changed = new Set();
  let currentChanged = false;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "session" && changes[key]) {
      currentChanged = true;
      renderCurrent(changes[key].newValue);
    }
    if (area !== "local") return;
    for (const [entryKey, update] of Object.entries(changes)) {
      if (!entryKey.startsWith("history:")) continue;
      changed.add(entryKey);
      if (update.newValue) entries.set(entryKey, update.newValue);
      else entries.delete(entryKey);
    }
    renderHistory();
  });
  const [saved, stored] = await Promise.all([chrome.storage.session.get(key), chrome.storage.local.get(null)]);
  if (!currentChanged) renderCurrent(saved[key]);
  for (const [entryKey, reservation] of Object.entries(stored)) {
    if (entryKey.startsWith("history:") && !changed.has(entryKey)) entries.set(entryKey, reservation);
  }
  renderHistory();
}
start().catch(() => { status.textContent = "Não foi possível carregar as reservas."; });
