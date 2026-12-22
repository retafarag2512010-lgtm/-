const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const STATUS = ['Submitted', 'Quality check', 'In transit', 'Delivered'];

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } }
};

const img = id => `https://images.unsplash.com/photo-${id}?w=600&q=70`;
const product = (id, name, category, price, qty, location, emoji, photo) =>
  ({ id, name, category, price, qty, location, emoji, image: photo ? img(photo) : '' });
const samples = [
  product(1, 'Tomatoes', 'Vegetables', 14, 5000, 'Beheira', '🍅', '1592924357228-91a4daadcfea'),
  product(2, 'Potatoes', 'Vegetables', 12, 12000, 'Menoufia', '🥔', '1518977676601-b53f82aba655'),
  product(3, 'Onions', 'Vegetables', 10, 8000, 'Sohag', '🧅', '1508747703725-719777637510'),
  product(4, 'Oranges', 'Fruits', 16, 7000, 'Qalyubia', '🍊', '1547514701-42782101795e'),
  product(5, 'Wheat', 'Grains', 15, 20000, 'Sharqia', '🌾', '1574323347407-f5e1ad6d020b'),
  product(6, 'Cucumbers', 'Vegetables', 13, 3000, 'Giza', '🥒', '1449300079323-02e209d9d3a6'),
  product(7, 'Strawberries', 'Fruits', 35, 1500, 'Ismailia', '🍓', '1464965911861-746a04b4bca6')
];

let mine = store.get('z_products', []);
let cart = store.get('z_cart', {});   // { productId: kg }
let orders = store.get('z_orders', []);
let filter = 'All';
const all = () => [...samples, ...mine];
const find = id => all().find(p => p.id == id);

function toast(message, error) {
  const t = $('#toast');
  t.textContent = message;
  t.className = 'show' + (error ? ' error' : '');
  clearTimeout(t.timer);
  t.timer = setTimeout(() => t.className = '', 2800);
}

/* Static content */
const icon = d => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  market: 'M3 9l2-5h14l2 5M4 9v11h16V9M9 20v-6h6v6',
  price: 'M3 3h8l10 10-8 8L3 11zM7.5 7.5h.01',
  check: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM8 12l3 3 5-6',
  doc: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
  truck: 'M2 6h11v10H2zM13 10h5l3 3v3h-8M6 19a2 2 0 100-4 2 2 0 000 4M17 19a2 2 0 100-4 2 2 0 000 4',
  pin: 'M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12zM12 11a2 2 0 100-4 2 2 0 000 4',
  pay: 'M3 6h18v12H3zM3 10h18M7 15h4',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'
};
const cards = (target, items) => $(target).innerHTML = items.map(([i, title, text]) =>
  `<article class="card">${icon(ICONS[i])}<h3>${title}</h3><p>${text}</p></article>`).join('');

cards('#benefits', [
  ['market', 'Direct Market Access', 'Farmers reach business buyers directly.'],
  ['price', 'Fair Prices', 'Each crop’s price is shown before ordering.'],
  ['check', 'Reliable Suppliers', 'Businesses find a steady source of produce.'],
  ['doc', 'Organized Trading', 'Clear agreements and trackable orders.']]);
cards('#serviceList', [
  ['doc', 'Contract Farming', 'Agree on crop, quantity, price and date before harvest.'],
  ['check', 'Quality Inspection', 'Arrange checks and record the results.'],
  ['truck', 'Transport Coordination', 'Plan pickup and delivery from farm to buyer.'],
  ['pin', 'Order Tracking', 'Follow each order from request to delivery.'],
  ['pay', 'Payment Agreements', 'Record the payment terms both sides accept.']]);
cards('#advantages', [
  ['market', 'Wider Market Reach', 'Farmers connect with many types of buyers.'],
  ['price', 'Price Transparency', 'Clear crop prices before ordering.'],
  ['pay', 'Fewer Middlemen', 'Farmers keep more of their profit.'],
  ['list', 'Integrated Services', 'Inspection, transport and tracking in one place.'],
  ['doc', 'Contract Farming', 'Clear agreements between farmers and buyers.'],
  ['pin', 'Local Farmer Support', 'Reaching village farmers through cooperatives.']]);
$('#steps').innerHTML = [['list', 'Farmers list their available crops'], ['market', 'Buyers browse agricultural products'],
  ['doc', 'Buyers submit their orders'], ['truck', 'Quality and transportation are coordinated'], ['check', 'Both parties follow the agreed terms']]
  .map(([i, text]) => `<li>${icon(ICONS[i])}<br>${text}</li>`).join('');

/* Marketplace */
function renderProducts() {
  const q = $('#search').value.trim().toLowerCase();
  const list = all().filter(p => (filter === 'All' || p.category === filter) && `${p.name} ${p.location}`.toLowerCase().includes(q));
  $('#filters').innerHTML = ['All', 'Vegetables', 'Fruits', 'Grains', 'Other']
    .map(c => `<button data-filter="${c}" class="${c === filter ? 'on' : ''}">${c}</button>`).join('');
  $('#products').innerHTML = list.map(p => `
    <article class="card product">
      <div class="photo" data-emoji="${p.emoji}">${p.image ? `<img src="${p.image}" alt="${esc(p.name)}" loading="lazy">` : ''}</div>
      <div><h3>${esc(p.name)}</h3><p class="price">EGP ${p.price} / kg</p>
      <p>${p.qty.toLocaleString()} kg available<br>📍 ${esc(p.location)}</p>
      <button class="btn" data-add="${p.id}">Add to Order</button></div>
    </article>`).join('') || '<p>No crops match. Try another search or category.</p>';
}

/* Order panel */
function renderCart() {
  const ids = Object.keys(cart).filter(find);
  $('#count').textContent = ids.length;
  $('#cartList').innerHTML = ids.map(id => `<li class="row"><span>${esc(find(id).name)}</span>
    <input type="number" min="1" max="${find(id).qty}" value="${cart[id]}" data-qty="${id}" aria-label="Kilograms">kg
    <button class="btn light small" data-remove="${id}">Remove</button></li>`).join('') || '<li>Your order is empty. Add crops from the marketplace.</li>';
  $('#total').textContent = 'Estimated total: EGP ' + ids.reduce((sum, id) => sum + cart[id] * find(id).price, 0).toLocaleString();
  store.set('z_cart', cart);
}

/* Dashboards */
const tracker = o => `<div class="track">${STATUS.map((s, i) => `<span class="${i <= o.status ? 'done' : ''}">${s}</span>`).join('')}</div>`;
function renderDashboards() {
  $('#myCrops').innerHTML = mine.map(p => `<li class="row">${esc(p.name)}: ${p.qty.toLocaleString()} kg at EGP ${p.price}</li>`).join('') || '<li>No crops yet. Add your first one.</li>';
  const rows = farmer => orders.map(o => `<li class="row"><b>Order #${o.id}</b><span>EGP ${o.total.toLocaleString()}</span>
    <small>${esc(o.items)}</small>${tracker(o)}
    ${farmer && o.status < 3 ? `<button class="btn small" data-next="${o.id}">Mark as ${STATUS[o.status + 1]}</button>` : ''}</li>`).join('')
    || '<li>No orders yet. Submit one from the marketplace.</li>';
  $('#incoming').innerHTML = rows(true);
  $('#myOrders').innerHTML = rows(false);
}
function showRole(role) {
  $('#farmerView').hidden = role !== 'farmer';
  $('#buyerView').hidden = role !== 'buyer';
  $$('[data-role]').forEach(b => b.classList.toggle('on', b.dataset.role === role));
}

/* Events */
document.addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (link) $('#menu').classList.remove('open');
  const btn = e.target.closest('button');
  if (!btn) return;
  const d = btn.dataset;
  if (btn.id === 'menuBtn') btn.setAttribute('aria-expanded', $('#menu').classList.toggle('open'));
  if ('auth' in d) { $('#menu').classList.remove('open'); if (d.auth) $('#authForm').role.value = d.auth; $('#auth').showModal(); }
  if (btn.id === 'authClose') $('#auth').close();
  if (d.filter) { filter = d.filter; renderProducts(); }
  if (d.add) {
    const p = find(d.add);
    cart[p.id] = Math.min((cart[p.id] || 0) + 100, p.qty);
    renderCart(); toast(`${p.name}: ${cart[p.id]} kg in your order`);
  }
  if (d.remove) { delete cart[d.remove]; renderCart(); toast('Removed from order'); }
  if (btn.id === 'cartBtn') $('#cart').hidden = !$('#cart').hidden;
  if (btn.classList.contains('close')) $('#cart').hidden = true;
  if (d.role) showRole(d.role);
  if (btn.id === 'submitOrder') {
    const ids = Object.keys(cart).filter(find);
    if (!ids.length) return toast('Add at least one crop first', true);
    orders.unshift({
      id: Date.now() % 100000, status: 0,
      items: ids.map(id => `${find(id).name} (${cart[id]} kg)`).join(', '),
      total: ids.reduce((sum, id) => sum + cart[id] * find(id).price, 0)
    });
    cart = {}; store.set('z_orders', orders);
    renderCart(); renderDashboards(); $('#cart').hidden = true;
    showRole('buyer'); $('#dashboard').scrollIntoView();
    toast('Demo order submitted');
  }
  if (d.next) {
    const order = orders.find(o => o.id == d.next);
    order.status++; store.set('z_orders', orders);
    renderDashboards(); toast(`Order #${order.id}: ${STATUS[order.status]} (demo)`);
  }
});

$('#search').addEventListener('input', renderProducts);
$('#cartList').addEventListener('change', e => {
  const id = e.target.dataset.qty, kg = Number(e.target.value);
  if (kg >= 1 && kg <= find(id).qty) cart[id] = kg;
  else toast(`Enter 1 to ${find(id).qty} kg`, true);
  renderCart();
});
// Hide broken images so the emoji placeholder shows
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
$$('img').forEach(i => { if (i.complete && !i.naturalWidth) i.remove(); });

function validate(form, rules) {
  let ok = true;
  for (const [name, test] of Object.entries(rules)) {
    const field = form.elements[name], good = test(field.value.trim());
    field.classList.toggle('invalid', !good);
    ok = ok && good;
  }
  return ok;
}
const filled = v => v.length >= 2;

$('#productForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.elements;
  if (!validate(e.target, { name: filled, price: v => v > 0, qty: v => v >= 1, location: filled }))
    return toast('Complete the highlighted fields', true);
  mine.push({ id: Date.now(), name: f.namedItem('name').value.trim(), category: f.category.value, price: +f.price.value, qty: +f.qty.value, location: f.location.value.trim(), emoji: '🌱', image: '' });
  store.set('z_products', mine);
  e.target.reset(); renderProducts(); renderDashboards(); toast('Product added to the marketplace');
});
$('#contactForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!validate(e.target, { name: filled, email: isEmail, message: v => v.length >= 10 }))
    return toast('Enter your name, a valid email and at least 10 characters', true);
  e.target.reset(); toast('Form checked. This demo does not send messages.');
});
$('#authForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!validate(e.target, { email: isEmail })) return toast('Enter a valid email', true);
  const role = e.target.elements.role.value;
  $('#auth').close(); showRole(role); $('#dashboard').scrollIntoView();
  toast(`Welcome to the ${role} demo`);
});

renderProducts(); renderCart(); renderDashboards(); showRole('farmer');
