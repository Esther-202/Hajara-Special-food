// If you rename the repository, update this line.
const REPO = "Esther-202/Hajara-Special-food";
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let token, data, sha, dirty = false;

async function api(path, options = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    ...options, cache: "no-store",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" }
  });
  if (!r.ok) throw new Error(
    r.status === 401 ? "That token is wrong or has expired." :
    r.status === 403 || r.status === 404 ? "The token can't edit this repository. Check it has Contents: Read and write." :
    r.status === 409 ? "The menu was changed somewhere else. Reload this page and try again." :
    `GitHub error ${r.status}`);
  return r.json();
}
const toBase64 = text => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
const fromBase64 = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, "")), c => c.charCodeAt(0)));
const say = text => $("status").textContent = text;
const touch = () => { dirty = true; say("You have unsaved changes."); };
window.onbeforeunload = e => { if (dirty) e.preventDefault(); };

async function load() {
  const file = await api("menu.json");
  sha = file.sha;
  data = JSON.parse(fromBase64(file.content));
  data.slides ||= [];
  data.offer ||= { active: false, label: "Special offer", title: "", percent: 0, image: "" };
  document.querySelectorAll("[data-s]").forEach(input => {
    const key = input.dataset.s, prop = input.type === "checkbox" ? "checked" : "value";
    input[prop] = data.settings[key];
    input.oninput = () => { data.settings[key] = input[prop]; touch(); };
  });
  render();
  $("login").hidden = true;
  $("editor").hidden = false;
}

function field(item, key, label, props = {}) {
  const input = el("input", { value: item[key], ...props });
  input.oninput = () => { item[key] = (key === "price" || key === "percent") ? Number(input.value) : input.value; touch(); };
  return el("label", {}, label, input);
}

// Shrink the photo in the browser, then store it in the repository.
async function upload(file, item) {
  say("Uploading photo…");
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
    const canvas = el("canvas", { width: bmp.width * scale, height: bmp.height * scale });
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const path = `images/${Date.now()}.jpg`;
    await api(path, { method: "PUT", body: JSON.stringify({ message: "Add food photo", content: canvas.toDataURL("image/jpeg", 0.82).split(",")[1] }) });
    item.image = path;
    dirty = true;
    render();
    say("Photo uploaded. Press Save changes. It may take a minute or two to appear.");
  } catch (err) { say("Photo failed: " + err.message); }
}

function photoInput(target) {
  const input = el("input", { type: "file", accept: "image/*" });
  input.onchange = () => input.files[0] && upload(input.files[0], target);
  return el("label", {}, target.image ? "Replace photo" : "Add photo", input);
}

function checkbox(target, key, label) {
  const input = el("input", { type: "checkbox", checked: target[key] });
  input.onchange = () => { target[key] = input.checked; touch(); };
  return el("label", { className: "check" }, input, label);
}

function renderBanners() {
  $("slides").replaceChildren(...data.slides.map((s, n) => el("div", { className: "panel" },
    field(s, "title", "Headline"), field(s, "text", "Short text"), photoInput(s),
    el("button", { className: "danger", textContent: "Delete slide", onclick: () => { data.slides.splice(n, 1); touch(); render(); } }))));
  const o = data.offer;
  $("offer").replaceChildren(checkbox(o, "active", "Show this offer"), field(o, "label", "Small heading"), field(o, "title", "Offer headline"),
    field(o, "percent", "Percent off the whole order (0 = banner only)", { type: "number", min: 0, max: 90 }), photoInput(o));
}

function render() {
  renderBanners();
  $("cats").replaceChildren(...[...new Set(data.items.map(i => i.category))].map(c => el("option", { value: c })));
  $("list").replaceChildren(...data.items.map((item, n) => {
    const available = el("input", { type: "checkbox", checked: item.available });
    available.onchange = () => { item.available = available.checked; touch(); };
    const photo = el("input", { type: "file", accept: "image/*" });
    photo.onchange = () => photo.files[0] && upload(photo.files[0], item);
    const category = field(item, "category", "Category");
    category.querySelector("input").setAttribute("list", "cats");
    return el("div", { className: "panel" },
      field(item, "name", "Food name"),
      field(item, "price", "Price (GHS)", { type: "number", min: 0, step: "0.5" }),
      category,
      field(item, "description", "Short description", { value: item.description || "" }),
      field(item, "badge", "Label on photo (e.g. Bestseller, optional)", { value: item.badge || "" }),
      el("label", {}, item.image ? "Replace photo" : "Add photo", photo),
      el("div", { className: "row" },
        el("label", { className: "check" }, available, "Available"),
        el("button", { className: "danger", textContent: "Delete", onclick: () => {
          if (confirm(`Delete ${item.name || "this item"}?`)) { data.items.splice(n, 1); touch(); render(); }
        } })));
  }));
}

$("addSlide").onclick = () => { data.slides.push({ title: "", text: "", image: "" }); touch(); render(); };

$("add").onclick = () => {
  data.items.push({ id: "item-" + Date.now(), name: "", price: 0, category: "Main Dishes", image: "", available: true });
  touch(); render();
  $("list").lastChild.querySelector("input").focus();
};

$("save").onclick = async () => {
  if (data.items.some(i => !i.name.trim() || !i.category.trim() || !(i.price > 0))) return say("Every food needs a name, a category and a price above 0.");
  if (!(data.offer.percent >= 0 && data.offer.percent <= 90)) return say("The offer percent must be between 0 and 90.");
  data.settings.whatsapp = data.settings.whatsapp.replace(/\D/g, "");
  if (!/^233\d{9}$/.test(data.settings.whatsapp)) return say("WhatsApp number must be 233 followed by 9 digits.");
  $("save").disabled = true;
  say("Saving…");
  try {
    const result = await api("menu.json", { method: "PUT", body: JSON.stringify({ message: "Update menu", content: toBase64(JSON.stringify(data, null, 2)), sha }) });
    sha = result.content.sha;
    dirty = false;
    say("Saved. Customers will see it in a minute or two.");
  } catch (err) { say("Not saved: " + err.message); }
  $("save").disabled = false;
};

async function signIn(value) {
  token = value;
  try { await load(); sessionStorage.setItem("hajaraToken", token); }
  catch (err) { alert(err.message); }
}
$("login").onsubmit = e => { e.preventDefault(); signIn($("token").value.trim()); };
if (sessionStorage.getItem("hajaraToken")) signIn(sessionStorage.getItem("hajaraToken"));
