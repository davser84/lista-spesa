import { html, render, useState, useEffect, useLayoutEffect, useRef } from './vendor/preact-htm.js';
import * as store from './store.js';
import { cleanName, itemId, sections, search, parseLines, shopOf, shopName, newShop, whoIsWho } from './logic.js';
import { DEPTS, byDept, deptOf, guessDept, fullOrder } from './departments.js';
import { emojiOf } from './emoji.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// How much of the page the keyboard covers. iOS lays it over the page, so what is fixed to the bottom of the
// screen would end up behind it: styles.css lifts it by this much.
const view = window.visualViewport;
const seenHeight = () => (view.height > 0 ? view.height : window.innerHeight); // iOS may lose count when the app comes back
function measureKeyboard() {
  const covered = Math.max(window.innerHeight, document.documentElement.clientHeight) - seenHeight() - view.offsetTop;
  document.documentElement.style.setProperty('--keyboard', `${Math.max(0, Math.round(covered))}px`);
}
view.addEventListener('resize', measureKeyboard);
view.addEventListener('scroll', measureKeyboard);

// What can be seen of the page, in the terms of getBoundingClientRect. With the keyboard open the page slides under
// the screen, and what is fixed goes with it: `corner`, fixed at the top, is then away from 0 where the
// measures start from the screen, as on iOS, and stays at 0 where they start from the page.
const corner = document.body.appendChild(document.createElement('div'));
corner.className = 'corner';
function seen() {
  const top = corner.getBoundingClientRect().top ? 0 : view.offsetTop;
  return { top, bottom: top + seenHeight() };
}

const icon = (d, size = 24) => html`<svg class="icon" width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true"><path d=${d} /></svg>`;
const ICONS = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20l1-4.5L16 4.5a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L8.500 19 4 20zM14.500 6l3.500 3.500',
  settings: 'M4 7h8.500M19.500 7H20M4 17h.5M11.500 17H20M16 3.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM8 13.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
  drag: 'M5 9h14M5 15h14',
  bin: 'M4.500 7h15M9.500 7V4.500h5V7M6.500 7l1 12.500h9l1-12.500M10 11v5M14 11v5'
};

// True once `on` has lasted `ms`: shorter waits are not worth a message.
function useLasting(on, ms) {
  const [lasting, setLasting] = useState(false);
  useEffect(() => {
    if (!on) return setLasting(false);
    const timer = setTimeout(setLasting, ms, true);
    return () => clearTimeout(timer);
  }, [on]);
  return on && lasting;
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}

// ---------- screens before the list ----------

function Message({ title, children }) {
  return html`<main class="message"><h1>${title}</h1>${children}</main>`;
}

const SIGN_IN_ERRORS = {
  'auth/invalid-credential': 'Email o password non corretta.',
  'auth/invalid-email': 'Questa email non è scritta bene.',
  'auth/user-disabled': 'Questo account è stato disattivato.',
  'auth/too-many-requests': 'Troppi tentativi. Riprova tra qualche minuto.',
  'auth/network-request-failed': 'Non riesco a collegarmi. Controlla la connessione e riprova.',
  'auth/operation-not-allowed': 'In Firebase va attivato l’accesso con email e password (README, passo 2).'
};

function SignIn() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    setBusy(true);
    setError('');
    try {
      await store.signIn(form.get('email').trim(), form.get('password'));
    } catch (err) {
      setError(SIGN_IN_ERRORS[err.code] || `Accesso non riuscito (${err.code || err.message}).`);
      setBusy(false);
    }
  }

  return html`<${Message} title="Spesa">
    <p>La lista è privata: la vede solo chi ha uno dei due account.</p>
    <form class="form" onSubmit=${submit}>
      <label>Email
        <input type="email" name="email" autocomplete="username" autocapitalize="off" autocorrect="off" required />
      </label>
      <label>Password
        <input type="password" name="password" autocomplete="current-password" required />
      </label>
      ${error && html`<p class="error" role="alert">${error}</p>`}
      <button class="primary" disabled=${busy}>${busy ? 'Entro…' : 'Entra'}</button>
    </form>
  <//>`;
}

// Signed in, but the rules do not let this account in (or they have just been published).
function NotAllowed({ user }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(user.uid).then(() => setCopied(true));
  return html`<${Message} title="Account non autorizzato">
    <p>${user.email} non è tra gli account che possono vedere la lista.</p>
    <p>Se deve poterla vedere, il suo UID va inserito nelle regole di Firestore (README, passo 3):</p>
    <p class="uid">${user.uid}</p>
    <button class="secondary" onClick=${copy}>${copied ? 'Copiato' : 'Copia UID'}</button>
    <p>Dopo aver pubblicato le regole aspetta un minuto, poi riprova.</p>
    <button class="primary" onClick=${() => location.reload()}>Riprova</button>
    <${SignOutButton} />
  <//>`;
}

function SignOutButton() {
  const [text, setText] = useState('Esci da questo telefono');
  async function leave() {
    setText('Esco…');
    if (await store.leave()) location.reload();
    else setText('Prima di uscire serve la rete: ci sono modifiche da inviare');
  }
  return html`<button class="secondary" onClick=${leave}>${text}</button>`;
}

// ---------- pop-ups ----------

function Sheet({ title, onClose, children }) {
  const box = useRef();
  useLayoutEffect(() => { box.current.showModal(); }, []);
  // A tap outside the sheet lands on the dialog element itself.
  const outside = (e) => { if (e.target === box.current) box.current.close(); };
  return html`<dialog ref=${box} class="sheet" onClose=${onClose} onClick=${outside}>
    <div class="sheet-body">
      <div class="sheet-title">
        <h2 tabindex="-1" autofocus>${title}</h2>
        <button class="icon-button" aria-label="Chiudi" onClick=${() => box.current.close()}>${icon(ICONS.close)}</button>
      </div>
      ${children}
    </div>
  </dialog>`;
}

function EditSheet({ item, items, shops, people, order, onSave, onClose, onRemove }) {
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const name = cleanName(form.get('name'));
    const id = itemId(name);
    if (!id) return setError('Scrivi un nome.');
    const twin = id !== item.id && items.find((i) => i.id === id);
    if (twin) return setError(`C’è già una voce con questo nome: ${twin.name}.`);
    const chosen = form.get('dept');
    // Left as it was, the department goes on following the name.
    const dept = chosen === deptOf(item) ? item.dept : chosen === guessDept(name) ? '' : chosen;
    const to = form.get('shop');
    const shop = !to || to === shopOf(item, shops).id ? item.shop : to;
    onSave(item, { name, note: form.get('note').trim(), dept, shop });
    onClose();
  }

  const asker = people[item.by];
  const buyer = !item.needed && people[item.boughtBy];
  return html`<${Sheet} title="Modifica voce" onClose=${onClose}>
    ${(asker || buyer) && html`<div class="story">
      ${asker && html`<p><${Initial} of=${asker} />Messa in lista da ${asker.name}</p>`}
      ${buyer && html`<p><${Circle} size="20" done by=${buyer} />Comprata da ${buyer.name}</p>`}
    </div>`}
    <form class="form" onSubmit=${submit}>
      <label>Nome <input name="name" defaultValue=${item.name} maxlength="80" autocomplete="off" /></label>
      <label>Nota <input name="note" defaultValue=${item.note} maxlength="120" autocomplete="off" placeholder="Quantità, marca…" /></label>
      ${shops.length > 1 && html`<fieldset class="choice">
        <legend>Negozio</legend>
        ${shops.map((s) => html`<label key=${s.id}><input type="radio" name="shop" value=${s.id} checked=${s === shopOf(item, shops)} /><span>${s.name}</span></label>`)}
      </fieldset>`}
      <label>Reparto <select name="dept">
        ${order.map((d) => html`<option value=${d} selected=${d === deptOf(item)}>${DEPTS[d].name}</option>`)}
      </select></label>
      ${error && html`<p class="error" role="alert">${error}</p>`}
      <button class="primary">Salva</button>
      <button type="button" class="danger" onClick=${() => { onRemove(item); onClose(); }}>Elimina voce</button>
    </form>
  <//>`;
}

// One shop per line, with its name to be changed on the spot, and an empty line for a new one.
function Shops({ shops, items }) {
  const [error, setError] = useState('');

  function add(e) {
    e.preventDefault();
    const text = new FormData(e.target).get('name');
    const shop = newShop(text, shops);
    setError(shop ? '' : itemId(text) ? `${shopName(text)} c’è già.` : 'Scrivi il nome del negozio.');
    if (!shop) return;
    store.addShop(shop);
    e.target.reset();
  }
  function rename(e, shop) {
    const name = shopName(e.target.value);
    const twin = shops.find((s) => s !== shop && itemId(s.name) === itemId(name));
    setError(twin ? `${twin.name} c’è già.` : '');
    if (itemId(name) && !twin) store.renameShop(shop, name);
    else e.target.value = shop.name;
  }
  function remove(shop) {
    const rest = shops.filter((s) => s !== shop);
    const count = items.filter((i) => shopOf(i, shops) === shop).length;
    const then = count === 0 ? '' : rest.length === 0 ? ' Le voci restano, in una lista sola.'
      : count === 1 ? ` La sua voce passa nella lista ${rest[0].name}.` : ` Le sue ${count} voci passano nella lista ${rest[0].name}.`;
    if (confirm(`Eliminare ${shop.name}?${then}`)) store.removeShop(shop);
  }

  return html`<div class="shop-names">
    ${shops.map((s) => html`<div key=${s.id}>
      <input defaultValue=${s.name} aria-label=${`Nome di ${s.name}`} maxlength="24" autocomplete="off" enterkeyhint="done" onChange=${(e) => rename(e, s)} />
      <button class="icon-button" aria-label=${`Elimina ${s.name}`} onClick=${() => remove(s)}>${icon(ICONS.bin, 20)}</button>
    </div>`)}
    <form onSubmit=${add}>
      <input name="name" placeholder="Nuovo negozio" aria-label="Nuovo negozio" maxlength="24" autocomplete="off" enterkeyhint="done" />
      <button class="icon-button" aria-label="Aggiungi il negozio">${icon(ICONS.plus)}</button>
    </form>
    ${error && html`<p class="error" role="alert">${error}</p>`}
  </div>`;
}

// The departments in a column, to be dragged by their handle (or moved with the arrow keys).
function DeptOrder({ order, onOrder }) {
  const [moving, setMoving] = useState(null); // { dept, order }: how it would be if let go now
  const box = useRef();
  const shown = moving?.order ?? order;
  useEffect(() => setMoving(null), [order.join()]); // the new order has been saved, or arrived from the other phone

  const moved = (dept, to) => {
    const rest = shown.filter((d) => d !== dept);
    return [...rest.slice(0, to), dept, ...rest.slice(to)];
  };
  function grab(e, dept) {
    box.current.setPointerCapture(e.pointerId);
    setMoving({ dept, order });
  }
  function drag(e) {
    if (!moving?.dept) return;
    const { top, height } = box.current.getBoundingClientRect();
    const to = Math.floor(((e.clientY - top) / height) * order.length);
    setMoving({ dept: moving.dept, order: moved(moving.dept, Math.max(0, Math.min(order.length - 1, to))) });
  }
  function drop() {
    if (!moving?.dept) return;
    const changed = moving.order.join() !== order.join();
    setMoving(changed ? { order: moving.order } : null);
    if (changed) onOrder(moving.order);
  }
  function key(e, dept, i) {
    const to = i + ({ ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0);
    if (to === i || to < 0 || to === order.length) return;
    e.preventDefault();
    onOrder(moved(dept, to));
  }
  return html`<ol ref=${box} class="order" onPointerMove=${drag} onPointerUp=${drop} onPointerCancel=${() => setMoving(null)}>
    ${shown.map((dept, i) => html`<li key=${dept} class=${dept === moving?.dept ? 'moving' : ''}>
      <span>${DEPTS[dept].name}</span>
      <button class="icon-button" aria-label=${`Sposta ${DEPTS[dept].name}`}
        onPointerDown=${(e) => grab(e, dept)} onKeyDown=${(e) => key(e, dept, i)}>${icon(ICONS.drag)}</button>
    </li>`)}
  </ol>`;
}

// ---------- the list ----------

// Swiped to the left, a row uncovers the button that deletes its item, as in the iPhone's own apps. On a touch
// screen each row is a strip that scrolls sideways, and the browser brings it to rest either closed or on the
// button (styles.css): a flick can do no more than uncover it. A finger lifted after two thirds of the way
// deletes the item straight off.
let openRow = null; // the last row that was slid open
const isOpen = () => openRow?.scrollLeft > 20;
const isFar = (row) => row.scrollLeft > (row.clientWidth * 2) / 3;
const closeRow = () => openRow.scrollTo({ left: 0, behavior: 'smooth' });

// Outside the button, a tap on an open row closes it and does not tick the item. Neither does a tap on another
// row, meant to close this one.
let onlyCloses = false;
window.addEventListener('pointerdown', (e) => {
  const elsewhere = isOpen() && !openRow.contains(e.target);
  if (elsewhere) closeRow();
  onlyCloses = elsewhere && Boolean(e.target.closest('.row'));
}, true);
window.addEventListener('click', (e) => {
  const onIt = isOpen() && openRow.contains(e.target) && !e.target.closest('.delete');
  if (onIt) closeRow();
  if (onIt || onlyCloses) e.stopPropagation();
  onlyCloses = false;
}, true);

// An empty circle is still to buy, a filled one is already bought, in the colour of who bought it.
function Circle({ size = 24, done, by }) {
  return html`<svg class=${`circle${done ? ' done' : ''}${by ? ` ${by.tone}` : ''}`} width=${size} height=${size} viewBox="0 0 28 28" aria-hidden="true">
    <circle cx="14" cy="14" r="12" /><path d="M8.500 14.500l3.800 3.800 7.200-8" />
  </svg>`;
}

// Who has put an item on the list.
const Initial = ({ of }) => html`<span class=${`initial ${of.tone}`} aria-hidden="true">${of.initial}</span>`;

function Row({ item, people, hint, onTap, onEdit, onRemove }) {
  const justAdded = item.needed && Date.now() - item.since < 3000;
  const emoji = emojiOf(item);
  const asker = people[item.by];
  const buyer = !item.needed && people[item.boughtBy];

  function slide(e) {
    const row = e.currentTarget;
    if (row.scrollLeft > 20) openRow = row;
    row.toggleAttribute('data-far', isFar(row));
  }
  function letGo(e) {
    if (isFar(e.currentTarget)) remove(e.currentTarget);
  }
  function remove(row) {
    const height = [`${row.offsetHeight}px`, 0];
    row.setAttribute('data-gone', '');
    row.animate({ height }, { duration: calm.matches ? 0 : 180, easing: 'ease-in-out', fill: 'forwards' })
      .onfinish = () => onRemove(item);
  }

  return html`<li class=${'row slides' + (justAdded ? ' just-added' : '')} data-id=${item.id} onScroll=${slide} onTouchEnd=${letGo}>
    <div class="item">
      <button class="tick" role="checkbox" aria-checked=${String(!item.needed)} onClick=${() => onTap(item)}>
        <${Circle} done=${!item.needed} by=${buyer} />
        <span class="words">
          <span class="name">${item.name}${emoji && html`<span class="emoji" aria-hidden="true">\u00A0${emoji}</span>`}</span>
          ${(hint || item.note) && html`<span class="note">${hint || item.note}</span>`}
          ${(asker || buyer) && html`<span class="spoken">${asker && `, messa in lista da ${asker.name}`}${buyer && `, comprata da ${buyer.name}`}</span>`}
        </span>
        ${asker && html`<${Initial} of=${asker} />`}
      </button>
      <button class="icon-button edit" aria-label=${'Modifica ' + item.name} onClick=${() => onEdit(item)}>${icon(ICONS.edit, 20)}</button>
    </div>
    <button class="delete" aria-label=${'Elimina ' + item.name} onClick=${(e) => remove(e.currentTarget.parentNode)}>${icon(ICONS.bin, 20)}Elimina</button>
  </li>`;
}

// Shown under the text field while typing: first what Enter does, then the similar items already saved.
function Results({ items, shops, shop, people, text, onAdd, onEdit, onRemove }) {
  const { exact, similar } = search(items, text);
  function hint(item) {
    const its = shopOf(item, shops);
    if (its === shop) return item.needed ? 'Già in lista' : 'Già comprato, tocca per rimettere in lista';
    return item.needed ? `Già nella lista ${its.name}` : `Già comprato, tocca per rimettere nella lista ${its.name}`;
  }
  const row = (item) => html`<${Row} key=${item.id} item=${item} people=${people} hint=${hint(item)} onTap=${onAdd} onEdit=${onEdit} onRemove=${onRemove} />`;
  const others = shops.filter((s) => s !== shop);
  return html`<main>
    <ul class="list" aria-label="Risultati">
      ${exact ? row(exact) : itemId(text) && html`<li class="row"><button class="tick" onClick=${() => onAdd(null)}>
        <span class="plus">${icon(ICONS.plus, 18)}</span>
        <span class="words">
          <span class="name">Aggiungi ${cleanName(text)}</span>
          <span class="note">${others.length > 0 && `Lista ${shop.name}, `}${DEPTS[guessDept(cleanName(text))].name}</span>
        </span>
      </button></li>`}
    </ul>
    ${!exact && others.length > 0 && html`<p class="elsewhere">Oppure a
      ${others.map((s) => html`<button key=${s.id} type="button" onClick=${() => onAdd(null, s)}>${s.name}</button>`)}
    </p>`}
    ${similar.length > 0 && html`<h2 class="dept">Simili, già salvati</h2>
      <ul class="list">${similar.map(row)}</ul>`}
  </main>`;
}

function Pasted({ list, shop, onAdd, onCancel }) {
  return html`<main class="pasted">
    <h2>${list.length} voci copiate</h2>
    <p>${list.slice(0, 6).map((i) => i.name).join(', ')}${list.length > 6 ? '…' : ''}</p>
    <button class="primary" onClick=${() => onAdd(true)}>${shop ? `Metti nella lista ${shop.name}` : 'Metti nella lista da comprare'}</button>
    <button class="secondary" onClick=${() => onAdd(false)}>Salva tra i già comprati</button>
    <button class="secondary" onClick=${onCancel}>Annulla</button>
  </main>`;
}

// Asked once: without a name there is no initial.
function YourName() {
  function submit(e) {
    e.preventDefault();
    const name = cleanName(new FormData(e.target).get('name'));
    if (itemId(name)) store.saveName(name);
  }
  return html`<form class="form your-name" onSubmit=${submit}>
    <label>Come ti chiami?
      <input name="name" maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" />
    </label>
    <p class="hint">La tua iniziale comparirà accanto alle voci che metti in lista. Il nome lo vede solo chi usa questa lista.</p>
    <button class="primary">Salva</button>
  </form>`;
}

// The list open on this phone: the other one has its own.
const lastShop = {
  get() { try { return localStorage.getItem('shop'); } catch { return null; } },
  set(id) { try { localStorage.setItem('shop', id); } catch { /* it will open on the main shop */ } }
};

function List({ user }) {
  const [list, setList] = useState(null);
  const [shopId, setShopId] = useState(lastShop.get);
  const [problem, setProblem] = useState(null);
  const [text, setText] = useState('');
  const [pasted, setPasted] = useState(null);
  const [held, setHeld] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [settings, setSettings] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();
  const toastBox = useRef();
  const brought = useRef(); // the last message that has been brought into view with its item
  const field = useRef();
  const bar = useRef();

  const online = useOnline();
  const offline = useLasting(Boolean(list) && !list.fresh, 5000) || !online;
  const sending = useLasting(Boolean(list) && list.pending, 1500);
  const slow = useLasting(!list, 1000);

  useEffect(() => store.watchList(setList, setProblem, (e) => say(`Modifica non salvata (${e.code})`)), []);
  // An item just added comes into view together with its message, which is right under it.
  useEffect(() => {
    const row = toastBox.current?.closest('.beside')?.previousElementSibling;
    if (!row || brought.current === toast) return;
    brought.current = toast;
    const screen = seen();
    const ceiling = screen.top + field.current.form.offsetHeight + 28; // 28: the name of the department
    const yellow = bar.current ? bar.current.offsetHeight + parseFloat(getComputedStyle(bar.current).bottom) : 0;
    const floor = screen.bottom - yellow - 8;
    const above = row.getBoundingClientRect().top - ceiling;
    const below = toastBox.current.getBoundingClientRect().bottom - floor;
    const by = Math.min(above, Math.max(0, below));
    if (by) window.scrollBy({ top: by, behavior: calm.matches ? 'auto' : 'smooth' });
  }, [toast, list]);
  useEffect(() => { if (list?.fresh) store.sign(list.items); }, [list?.fresh]);
  // The app works: from now on keep it on the phone, so that it opens without a network.
  useEffect(() => { if (list?.fresh) navigator.serviceWorker?.register('sw.js').catch(console.warn); }, [list?.fresh]);

  if (problem) {
    return problem.code === 'permission-denied'
      ? html`<${NotAllowed} user=${user} />`
      : html`<${Message} title="La lista non si apre">
          <p>${problem.message}</p>
          <button class="primary" onClick=${() => location.reload()}>Riprova</button>
        <//>`;
  }
  if (!list) return slow && html`<${Message} title="Spesa"><p>Carico la lista…</p><//>`;

  const { items, shops, fresh } = list;
  const people = whoIsWho(list.people);
  const shop = shops.find((s) => s.id === shopId) ?? shops[0];
  const order = fullOrder(shop?.depts ?? list.order);
  const { toBuy, bought } = sections(items.filter((i) => shopOf(i, shops) === shop), held);
  const total = sections(items, held).toBuy.length;
  const editing = items.find((i) => i.id === editingId);
  const edit = (item) => setEditingId(item.id);
  const saveOrder = (depts) => (shop ? store.saveShopOrder(shop, depts) : store.saveOrder(depts));

  function choose({ id }) {
    lastShop.set(id);
    setShopId(id);
  }

  // `under`: the item just added to this list, for a message about it.
  function say(message, undo, under) {
    clearTimeout(toastTimer.current);
    measureKeyboard();
    setToast({ message, undo, under });
    toastTimer.current = setTimeout(setToast, undo ? 6000 : 3000, null);
  }

  // The item shows its tick where it is, and moves to the other part a moment later. Tapped again in
  // that moment, it goes back to how it was.
  function tap(item) {
    const before = held[item.id];
    if (before) {
      setToast(null);
      return store.putBack(before);
    }
    setHeld((h) => ({ ...h, [item.id]: item }));
    setTimeout(() => setHeld(({ [item.id]: moved, ...rest }) => rest), 450);
    if (item.needed) store.bought(item); else store.need(item);
    say(`${item.needed ? 'Comprato' : 'Di nuovo in lista'}: ${item.name}`, () => store.putBack(item));
  }

  // From the text field: `known` is the item tapped, or null for the text as it is. An item already known goes
  // back to its own shop, whatever list is open; a new one goes to `to`.
  function add(known, to = shop) {
    const item = known ?? search(items, text).exact ?? { id: itemId(text), name: cleanName(text), shop: to?.id, isNew: true };
    if (!item.id) return;
    setText('');
    field.current.focus();
    const its = shopOf(item, shops);
    const there = its !== shop && `nella lista ${its.name}`;
    if (item.needed) return say(`Già ${there || 'in lista'}: ${item.name}`);
    store.need(item);
    say(`${item.isNew ? `Aggiunto ${there || `in ${DEPTS[guessDept(item.name)].name}`}` : `Di nuovo ${there || 'in lista'}`}: ${item.name}`,
      () => (item.isNew ? store.remove(item) : store.putBack(item)), there ? undefined : item.id);
  }

  function saveEdit(item, fields) {
    store.edit(item, fields);
    const now = { ...item, ...fields, id: itemId(fields.name) };
    const to = shopOf(now, shops);
    if (to !== shopOf(item, shops)) say(`Spostato nella lista ${to.name}: ${now.name}`, () => store.edit(now, { ...fields, shop: item.shop }));
  }

  function remove(item) {
    store.remove(item);
    say(`Eliminato: ${item.name}`, () => store.restore(item));
  }

  // Several lines pasted together are a list copied from elsewhere, one item per line.
  function paste(e) {
    const lines = parseLines(e.clipboardData.getData('text'));
    if (lines.length < 2) return;
    e.preventDefault();
    setPasted(lines);
  }

  function addPasted(needed) {
    const known = new Map(items.map((i) => [i.id, i]));
    const missing = pasted.filter(({ id }) => !(needed ? known.get(id)?.needed : known.has(id)));
    store.addAll(missing.map(({ id, name }) => known.get(id) ?? { id, name, shop: shop?.id, isNew: true }), needed);
    say(`Aggiunte: ${missing.length}. Già presenti: ${pasted.length - missing.length}.`);
    setPasted(null);
  }

  function rename(e) {
    const name = cleanName(e.target.value);
    if (itemId(name)) store.saveName(name, Boolean(people[user.uid]));
    else e.target.value = people[user.uid]?.name ?? '';
  }

  // The bar between the two parts brings the other one into view.
  function jump() {
    const zone = bar.current.nextElementSibling;
    if (zone.getBoundingClientRect().top > window.innerHeight / 2) zone.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const status = offline ? 'Offline' : sending ? 'Invio…' : fresh ? 'Sincronizzata' : 'Aggiorno…';
  const message = toast && html`<div ref=${toastBox} class="toast" role="status" onMouseDown=${(e) => e.preventDefault()}>
    <span>${toast.message}</span>
    ${toast.undo && html`<button type="button" onClick=${() => { toast.undo(); setToast(null); }}>Annulla</button>`}
  </div>`;

  return html`
    <header hidden=${Boolean(itemId(text))}>
      <div class="title">
        <h1>Spesa</h1>
        <button class="icon-button" aria-label="Impostazioni" onClick=${() => setSettings(true)}>${icon(ICONS.settings)}</button>
      </div>
      <p class="status">
        <span>${total ? `${total} da comprare` : 'Niente da comprare'}${total > 0 && shops.length > 1 && ' in tutto'}</span>
        <span class=${offline ? 'sync offline' : 'sync'} role="status">${status}</span>
      </p>
      ${offline && html`<p class="notice">Quello che cambi resta sul telefono e parte appena torna la rete.</p>`}
      ${shops.length > 1 && html`<nav class="shops" aria-label="Negozi">
        ${shops.map((s) => {
          const count = items.filter((i) => i.needed && shopOf(i, shops) === s).length;
          return html`<button key=${s.id} aria-pressed=${String(s === shop)} onClick=${() => choose(s)}>${s.name}${count > 0 && html`<span>${count}</span>`}</button>`;
        })}
      </nav>`}
    </header>

    <form class="field" onSubmit=${(e) => { e.preventDefault(); add(null); }}>
      <input ref=${field} type="text" value=${text} onInput=${(e) => { setText(e.target.value); setToast(null); }} onPaste=${paste}
        placeholder=${shops.length > 1 ? `Cerca o aggiungi a ${shop.name}` : 'Cerca o aggiungi'} aria-label="Cerca o aggiungi" maxlength="80"
        autocomplete="off" autocapitalize="sentences" enterkeyhint="done" />
      ${text && html`<button type="button" class="icon-button" aria-label="Cancella il testo"
        onClick=${() => { setText(''); field.current.focus(); }}>${icon(ICONS.close, 20)}</button>`}
      ${!toast?.under && message}
    </form>

    ${pasted ? html`<${Pasted} list=${pasted} shop=${shop} onAdd=${addPasted} onCancel=${() => setPasted(null)} />`
      : itemId(text) ? html`<${Results} items=${items} shops=${shops} shop=${shop} people=${people} text=${text} onAdd=${add} onEdit=${edit} onRemove=${remove} />`
      : html`<main>
          ${fresh && !people[user.uid] && html`<${YourName} />`}
          ${items.length === 0 && html`<p class="empty">${fresh
            ? 'La lista è vuota. Scrivi qui sopra la prima cosa da comprare, oppure incolla una lista copiata da Note o Promemoria: una riga, una voce.'
            : 'Non riesco a raggiungere la lista. Controlla la connessione e, se è il primo avvio, che il database Firestore esista (README, passo 3).'}</p>`}
          ${items.length > 0 && toBuy.length + bought.length === 0 && html`<p class="empty">La lista ${shop.name} è vuota. Scrivi qui sopra cosa comprare lì, oppure spostaci una voce: tocca la sua matita e scegli ${shop.name}.</p>`}
          <section aria-label="Da comprare">
            ${byDept(toBuy, order).map((group) => html`<div key=${group.dept}>
              <h2 class="dept">${DEPTS[group.dept].name}</h2>
              <ul class="list">
                ${group.items.flatMap((i) => [
                  html`<${Row} key=${i.id} item=${i} people=${people} onTap=${tap} onEdit=${edit} onRemove=${remove} />`,
                  i.id === toast?.under && html`<li key="message" class="beside">${message}</li>`
                ])}
              </ul>
            </div>`)}
          </section>
          ${bought.length > 0 && html`
            <button ref=${bar} class="bar" onClick=${jump}><span>Già comprati</span><span>${bought.length}</span></button>
            <ul class="list bought" aria-label="Già comprati">
              ${bought.map((i) => html`<${Row} key=${i.id} item=${i} people=${people} onTap=${tap} onEdit=${edit} onRemove=${remove} />`)}
            </ul>`}
        </main>`}

    ${editing && html`<${EditSheet} key=${editing.id} item=${editing} items=${items} shops=${shops} people=${people} order=${order} onSave=${saveEdit} onClose=${() => setEditingId(null)} onRemove=${remove} />`}
    ${settings && html`<${Sheet} title="Impostazioni" onClose=${() => setSettings(false)}>
      <div>
        <h3>Negozi</h3>
        <p class="hint">${shops.length === 0
          ? 'Se comprate cose diverse in negozi diversi, scrivi qui i negozi: ognuno avrà la sua lista. Comincia da quello principale, che si tiene le voci di adesso.'
          : 'Ognuno ha la sua lista. Per spostare una voce, tocca la sua matita.'}</p>
      </div>
      <${Shops} shops=${shops} items=${items} />
      <div>
        <h3>Ordine dei reparti${shops.length > 1 && `: ${shop.name}`}</h3>
        <p class="hint">Trascinali nell’ordine in cui li incontrate al supermercato. Vale su tutti e due i telefoni.${shops.length > 1 && ' Per un altro negozio, apri prima la sua lista.'}</p>
      </div>
      <${DeptOrder} key=${shop?.id} order=${order} onOrder=${saveOrder} />
      <div>
        <h3>Account</h3>
        <p class="hint">${user.email}</p>
      </div>
      <div class="form">
        <label>Il tuo nome
          <input defaultValue=${people[user.uid]?.name ?? ''} maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" onChange=${rename} />
        </label>
      </div>
      <${SignOutButton} />
    <//>`}`;
}

// ---------- start ----------

const root = document.getElementById('app');

function show(user) {
  window.appStarted = true;
  render(user ? html`<${List} key=${user.uid} user=${user} />` : html`<${SignIn} />`, root);
}

if (store.configured) {
  store.start(show);
} else {
  window.appStarted = true;
  render(html`<${Message} title="Manca la configurazione">
    <p>Apri js/firebase-config.js e inserisci i dati del tuo progetto Firebase (README, passo 4).</p>
  <//>`, root);
}
