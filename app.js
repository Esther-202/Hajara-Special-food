const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let data, category = "All";
let cart = {};
try { cart = JSON.parse(localStorage.getItem("hajaraCart")) || {}; } catch {}

const find = id => data.items.find(i => i.id === id && i.available);
const lines = () => Object.entries(cart).filter(([id]) => find(id)).map(([id, qty]) => ({ ...find(id), qty }));
const total = () => lines().reduce((s, l) => s + l.price * l.qty, 0);

function change(id, by) {
  cart[id] = (cart[id] || 0) + by;
  if (cart[id] <= 0) delete cart[id];
  try { localStorage.setItem("hajaraCart", JSON.stringify(cart)); } catch {}
  render();
}

function stepper(id) {
  return el("div", { className: "stepper" },
    el("button", { type: "button", textContent: "−", ariaLabel: "Remove one", onclick: () => change(id, -1) }),
    el("span", { textContent: cart[id] }),
    el("button", { type: "button", textContent: "+", ariaLabel: "Add one", onclick: () => change(id, 1) }));
}

function card(item) {
  const photo = el("div", { className: "photo", textContent: "🍽️" });
  if (item.image) photo.append(el("img", { src: item.image, alt: item.name, loading: "lazy", onerror: e => e.target.remove() }));
  let action;
  if (!item.available) action = el("span", { className: "soldout", textContent: "Sold out" });
  else if (cart[item.id]) action = stepper(item.id);
  else action = el("button", { className: "primary", textContent: "Add", disabled: !data.settings.open, onclick: () => change(item.id, 1) });
  return el("article", { className: "card" }, photo,
    el("h3", { textContent: item.name }),
    el("div", { className: "row" }, el("strong", { textContent: `GHS ${item.price}` }), action));
}

function render() {
  const cats = ["All", ...new Set(data.items.map(i => i.category))];
  $("tabs").replaceChildren(...cats.map(c => el("button", { textContent: c, className: c === category ? "active" : "", onclick: () => { category = c; render(); } })));
  $("menu").replaceChildren(...data.items.filter(i => category === "All" || i.category === category).map(card));
  const count = lines().reduce((s, l) => s + l.qty, 0);
  $("cartBar").hidden = !count;
  $("cartBar").textContent = `View order · ${count} item${count === 1 ? "" : "s"} · GHS ${total()}`;
  $("lines").replaceChildren(...(count ? lines().map(l => el("div", { className: "row line" },
    el("span", { textContent: l.name }), stepper(l.id), el("strong", { textContent: `GHS ${l.price * l.qty}` })))
    : [el("p", { textContent: "Your order is empty." })]));
  $("total").textContent = `Total: GHS ${total()}`;
}

$("cartBar").onclick = () => $("cart").showModal();
$("closeCart").onclick = () => $("cart").close();
$("orderForm").onsubmit = e => {
  e.preventDefault();
  if (!lines().length || !data.settings.open) return alert("Add some food first, or check that we're open.");
  const f = new FormData(e.target);
  const msg = [`*New order: ${data.settings.name}*`, "",
    `Name: ${f.get("name")}`, `Phone: ${f.get("phone")}`, `Address: ${f.get("address")}`, "",
    ...lines().map(l => `- ${l.qty} x ${l.name}: GHS ${l.price * l.qty}`), "",
    `*Total: GHS ${total()}*`, f.get("notes") ? `Notes: ${f.get("notes")}` : ""].join("\n").trim();
  window.open(`https://wa.me/${data.settings.whatsapp}?text=${encodeURIComponent(msg)}`, "_blank");
};

fetch("menu.json?t=" + Date.now()).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
  data = d;
  const s = d.settings;
  $("shopName").textContent = s.name;
  $("tagline").textContent = s.tagline;
  $("address").textContent = s.address;
  $("waLink").href = `https://wa.me/${s.whatsapp}`;
  $("closed").hidden = s.open;
  $("year").textContent = new Date().getFullYear();
  render();
}).catch(() => $("menu").textContent = "The menu couldn't load. Please refresh the page.");
