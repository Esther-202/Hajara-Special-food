const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let data, category = "All";
let cart = {};
try { cart = JSON.parse(localStorage.getItem("hajaraCart")) || {}; } catch {}

const find = id => data.items.find(i => i.id === id && i.available);
const lines = () => Object.entries(cart).filter(([id]) => find(id)).map(([id, qty]) => ({ ...find(id), qty }));
const subtotal = () => lines().reduce((s, l) => s + l.price * l.qty, 0);
const percent = () => data.offer?.active ? Math.min(90, Math.max(0, data.offer.percent || 0)) : 0;
const discount = () => Math.round(subtotal() * percent()) / 100;
const total = () => Math.round((subtotal() - discount()) * 100) / 100;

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

const icons = { "All": "🍽️", "Main Dishes": "🍛", "Extras": "🍗", "Drinks": "🥤", "Desserts": "🍰" };
let query = "", slide = 0, timer;

function picture(src, alt, cls) {
  const box = el("div", { className: cls, textContent: "🍽️" });
  if (src) box.append(el("img", { src, alt, loading: "lazy", onerror: e => e.target.remove() }));
  return box;
}

function card(item) {
  const photo = picture(item.image, item.name, "photo");
  if (item.badge) photo.append(el("span", { className: "badge", textContent: item.badge }));
  let action;
  if (!item.available) action = el("span", { className: "soldout", textContent: "Sold out" });
  else if (cart[item.id]) action = stepper(item.id);
  else action = el("button", { className: "plus", textContent: "+", ariaLabel: `Add ${item.name}`, disabled: !data.settings.open, onclick: () => change(item.id, 1) });
  return el("article", { className: "card" }, photo,
    el("h3", { textContent: item.name }),
    el("p", { className: "desc", textContent: item.description || "" }),
    el("div", { className: "row price" }, el("strong", { textContent: `GHS ${item.price}` }), action));
}

function goTo(n) {
  const count = $("track").children.length;
  if (!count) return;
  slide = (n + count) % count;
  $("track").style.transform = `translateX(-${slide * 100}%)`;
  [...$("dots").children].forEach((d, i) => d.className = i === slide ? "active" : "");
}
const play = () => { clearInterval(timer); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => goTo(slide + 1), 4000); };

function banners() {
  const slides = data.slides || [];
  $("slider").hidden = !slides.length;
  $("track").replaceChildren(...slides.map(s => el("div", { className: "slide" }, picture(s.image, "", "bg"),
    el("div", { className: "copy" }, el("h2", { textContent: s.title }), el("p", { textContent: s.text }),
      el("button", { className: "gold", textContent: "Order now →", onclick: showMenu })))));
  $("dots").replaceChildren(...slides.map((_, i) => el("button", { ariaLabel: `Slide ${i + 1}`, onclick: () => { goTo(i); play(); } })));
  goTo(0); play();
  let x;
  $("slider").ontouchstart = e => { x = e.touches[0].clientX; clearInterval(timer); };
  $("slider").ontouchend = e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 40) goTo(slide + (d < 0 ? 1 : -1)); play(); };

  const o = data.offer;
  $("offerBox").hidden = !o?.active || !o.title;
  if (!$("offerBox").hidden) $("offerBox").replaceChildren(picture(o.image, "", "bg"),
    el("div", { className: "copy" }, el("small", { textContent: o.label }), el("h2", { textContent: o.title }),
      el("button", { className: "gold", textContent: "Order now →", onclick: showMenu })));
}

const showMenu = () => $("dishes").scrollIntoView({ behavior: "smooth" });

function render() {
  const cats = ["All", ...new Set(data.items.map(i => i.category))];
  $("tabs").replaceChildren(...cats.map(c => el("button", { className: c === category ? "active" : "", onclick: () => { category = c; render(); } },
    el("span", { textContent: icons[c] || "🍴" }), c)));
  const shown = data.items.filter(i => (category === "All" || i.category === category) && `${i.name} ${i.description || ""}`.toLowerCase().includes(query));
  $("menu").replaceChildren(...(shown.length ? shown.map(card) : [el("p", { textContent: "No food found." })]));
  $("heading").textContent = category === "All" ? "Our dishes" : category;
  const count = lines().reduce((s, l) => s + l.qty, 0);
  $("count").textContent = count;
  $("count").hidden = !count;
  $("lines").replaceChildren(...(count ? lines().map(l => el("div", { className: "row line" },
    el("span", { textContent: l.name }), stepper(l.id), el("strong", { textContent: `GHS ${l.price * l.qty}` })))
    : [el("p", { textContent: "Your order is empty." })]));
  $("total").textContent = discount() ? `Total: GHS ${total()} (you save GHS ${discount()})` : `Total: GHS ${total()}`;
}

document.querySelectorAll("[data-cart]").forEach(b => b.onclick = () => $("cart").showModal());
$("search").oninput = e => { query = e.target.value.trim().toLowerCase(); render(); };
$("closeCart").onclick = () => $("cart").close();
$("orderForm").onsubmit = e => {
  e.preventDefault();
  if (!lines().length || !data.settings.open) return alert("Add some food first, or check that we're open.");
  const f = new FormData(e.target);
  const msg = [`*New order: ${data.settings.name}*`, "",
    `Name: ${f.get("name")}`, `Phone: ${f.get("phone")}`, `Address: ${f.get("address")}`, "",
    ...lines().map(l => `- ${l.qty} x ${l.name}: GHS ${l.price * l.qty}`), "",
    discount() ? `Discount (${percent()}%): -GHS ${discount()}` : "", `*Total: GHS ${total()}*`, f.get("notes") ? `Notes: ${f.get("notes")}` : ""].join("\n").replace(/\n{3,}/g, "\n\n").trim();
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
  banners();
  render();
}).catch(() => $("menu").textContent = "The menu couldn't load. Please refresh the page.");
