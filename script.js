// ✅ Add item to cart and store in localStorage
function addToCart(name, price) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  cart.push({ name, price });
  localStorage.setItem("cart", JSON.stringify(cart));
  alert(`${name} added to your cart!`);
}

// ✅ Display cart items (with remove buttons)
function displayCart() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  const cartItemsDiv = document.getElementById("cartItems");
  const cartTotalDiv = document.getElementById("cartTotal");

  if (cart.length === 0) {
    cartItemsDiv.innerHTML = "<p>Your cart is empty.</p>";
    cartTotalDiv.textContent = "";
    return;
  }

  let total = 0;
  let html = "";
  cart.forEach((item, index) => {
    total += item.price;
    html += `
      <div class="cart-item">
        <span>${item.name}</span>
        <span>GHS ${item.price}</span>
        <button class="remove-btn" onclick="removeFromCart(${index})">Remove</button>
      </div>`;
  });

  cartItemsDiv.innerHTML = html;
  cartTotalDiv.textContent = `Total: GHS ${total}`;
}

// ✅ Remove item by index
function removeFromCart(index) {
  let cart = JSON.parse(localStorage.getItem("cart")) || [];
  cart.splice(index, 1); // remove item
  localStorage.setItem("cart", JSON.stringify(cart));
  displayCart(); // refresh the cart view
}

// ✅ Send order to WhatsApp
function sendToWhatsApp() {
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  if (cart.length === 0) {
    alert("Your cart is empty!");
    return;
  }

  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const address = document.getElementById("address").value.trim();
  const notes = document.getElementById("notes").value.trim();

  if (!name || !phone || !address) {
    alert("Please fill in all required fields.");
    return;
  }

  let message = `*New Order from Hajara Special Joint*%0A%0A`;
  message += `👤 *Name:* ${name}%0A📞 *Phone:* ${phone}%0A🏠 *Address:* ${address}%0A%0A`;
  message += `🛒 *Order Details:*%0A`;

  let total = 0;
  cart.forEach(item => {
    message += `- ${item.name}: GHS ${item.price}%0A`;
    total += item.price;
  });

  message += `%0A💰 *Total:* GHS ${total}%0A`;
  if (notes) message += `%0A📝 *Notes:* ${notes}`;

  const vendorPhone = "233554245383m "; // Replace with your WhatsApp number
  const waUrl = `https://wa.me/${vendorPhone}?text=${message}`;

  window.open(waUrl, "_blank");
  localStorage.removeItem("cart");
}

// ✅ Auto-display cart on cart page
if (window.location.pathname.includes("cart.html")) {
  displayCart();
}
