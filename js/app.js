import { html, render, useState, useEffect, useLayoutEffect, useRef } from './vendor/preact-htm.js';
import * as store from './store.js';
import { cleanName, itemId, sections, search, parseLines } from './logic.js';
import { DEPTS, byDept, deptOf, guessDept, fullOrder } from './departments.js';
import { emojiOf } from './emoji.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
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

function EditSheet({ item, items, order, onClose, onRemove }) {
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
    store.edit(item, { name, note: form.get('note').trim(), dept });
    onClose();
  }

  return html`<${Sheet} title="Modifica voce" onClose=${onClose}>
    <form class="form" onSubmit=${submit}>
      <label>Nome <input name="name" defaultValue=${item.name} maxlength="80" autocomplete="off" /></label>
      <label>Nota <input name="note" defaultValue=${item.note} maxlength="120" autocomplete="off" placeholder="Quantità, marca…" /></label>
      <label>Reparto <select name="dept">
        ${order.map((d) => html`<option value=${d} selected=${d === deptOf(item)}>${DEPTS[d].name}</option>`)}
      </select></label>
      ${error && html`<p class="error" role="alert">${error}</p>`}
      <button class="primary">Salva</button>
      <button type="button" class="danger" onClick=${() => { onRemove(item); onClose(); }}>Elimina voce</button>
    </form>
  <//>`;
}

// The departments in a column, to be dragged by their handle (or moved with the arrow keys).
function DeptOrder({ order }) {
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
    if (changed) store.saveOrder(moving.order);
  }
  function key(e, dept, i) {
    const to = i + ({ ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0);
    if (to === i || to < 0 || to === order.length) return;
    e.preventDefault();
    store.saveOrder(moved(dept, to));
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

// An empty circle is still to buy, a filled one is already bought. Swiped away to the left, the item is
// deleted: on a touch screen the row is a strip that scrolls sideways, with a red part after it (styles.css).
function Row({ item, hint, onTap, onEdit, onRemove }) {
  const touched = useRef(false);
  const justAdded = item.needed && Date.now() - item.since < 3000;
  const emoji = emojiOf(item);

  // The finger moves the row, and the browser takes it to one end or the other: at the far end the item
  // goes. Only after a touch, because a page can also be scrolled by something else.
  function slide(e) {
    const row = e.currentTarget;
    if (!touched.current || row.scrollLeft < row.scrollWidth - row.clientWidth - 3) return;
    touched.current = false;
    const closing = row.animate([{ height: `${row.offsetHeight}px` }, { height: 0 }], { duration: calm.matches ? 0 : 160, easing: 'ease-out', fill: 'forwards' });
    closing.onfinish = () => onRemove(item);
  }

  return html`<li class=${'row' + (justAdded ? ' just-added' : '')} onPointerDown=${() => { touched.current = true; }} onScroll=${slide}>
    <div class="item">
      <button class="tick" role="checkbox" aria-checked=${String(!item.needed)} onClick=${() => onTap(item)}>
        <svg class="circle" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" /><path d="M8.500 14.500l3.800 3.800 7.200-8" /></svg>
        <span class="words">
          <span class="name">${item.name}${emoji && html`<span class="emoji" aria-hidden="true">\u00A0${emoji}</span>`}</span>
          ${(hint || item.note) && html`<span class="note">${hint || item.note}</span>`}
        </span>
      </button>
      <button class="icon-button edit" aria-label=${'Modifica ' + item.name} onClick=${() => onEdit(item)}>${icon(ICONS.edit, 20)}</button>
    </div>
    <div class="away" aria-hidden="true">${icon(ICONS.bin, 22)} Elimina</div>
  </li>`;
}

// Shown under the text field while typing: first what Enter does, then the similar items already saved.
function Results({ items, text, onAdd, onEdit, onRemove }) {
  const { exact, similar } = search(items, text);
  const row = (item) => html`<${Row} key=${item.id} item=${item} onTap=${onAdd} onEdit=${onEdit} onRemove=${onRemove}
    hint=${item.needed ? 'Già in lista' : 'Già comprato, tocca per rimettere in lista'} />`;
  return html`<main>
    <ul class="list" aria-label="Risultati">
      ${exact ? row(exact) : itemId(text) && html`<li class="row"><button class="tick" onClick=${() => onAdd(null)}>
        <span class="plus">${icon(ICONS.plus, 20)}</span>
        <span class="words">
          <span class="name">Aggiungi ${cleanName(text)}</span>
          <span class="note">${DEPTS[guessDept(cleanName(text))].name}</span>
        </span>
      </button></li>`}
    </ul>
    ${similar.length > 0 && html`<h2 class="heading">Simili, già salvati</h2>
      <ul class="list">${similar.map(row)}</ul>`}
  </main>`;
}

function Pasted({ list, onAdd, onCancel }) {
  return html`<main class="pasted">
    <h2>${list.length} voci copiate</h2>
    <p>${list.slice(0, 6).map((i) => i.name).join(', ')}${list.length > 6 ? '…' : ''}</p>
    <button class="primary" onClick=${() => onAdd(true)}>Metti nella lista da comprare</button>
    <button class="secondary" onClick=${() => onAdd(false)}>Salva tra i già comprati</button>
    <button class="secondary" onClick=${onCancel}>Annulla</button>
  </main>`;
}

function List({ user }) {
  const [list, setList] = useState(null);
  const [problem, setProblem] = useState(null);
  const [text, setText] = useState('');
  const [pasted, setPasted] = useState(null);
  const [held, setHeld] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [settings, setSettings] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef();
  const field = useRef();
  const bar = useRef();

  const online = useOnline();
  const offline = useLasting(Boolean(list) && !list.fresh, 5000) || !online;
  const sending = useLasting(Boolean(list) && list.pending, 1500);
  const slow = useLasting(!list, 1000);

  useEffect(() => store.watchList(setList, setProblem, (e) => say(`Modifica non salvata (${e.code})`)), []);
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

  const { items, fresh } = list;
  const order = fullOrder(list.order);
  const { toBuy, bought } = sections(items, held);
  const editing = items.find((i) => i.id === editingId);
  const edit = (item) => setEditingId(item.id);

  function say(message, undo) {
    clearTimeout(toastTimer.current);
    setToast({ message, undo });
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

  // From the text field: `known` is the item tapped, or null for the text as it is.
  function add(known) {
    const item = known ?? search(items, text).exact ?? { id: itemId(text), name: cleanName(text), isNew: true };
    if (!item.id) return;
    setText('');
    field.current.focus();
    if (item.needed) return say(`Già in lista: ${item.name}`);
    store.need(item);
    say(`${item.isNew ? `Aggiunto in ${DEPTS[guessDept(item.name)].name}` : 'Di nuovo in lista'}: ${item.name}`,
      () => (item.isNew ? store.remove(item) : store.putBack(item)));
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
    store.addAll(missing.map((i) => known.get(i.id) ?? i), needed);
    say(`Aggiunte: ${missing.length}. Già presenti: ${pasted.length - missing.length}.`);
    setPasted(null);
  }

  // The bar between the two parts brings the other one into view.
  function jump() {
    const zone = bar.current.nextElementSibling;
    if (zone.getBoundingClientRect().top > window.innerHeight / 2) zone.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const status = offline ? 'Offline' : sending ? 'Invio…' : fresh ? 'Sincronizzata' : 'Aggiorno…';

  return html`
    <header>
      <div class="title">
        <h1>Spesa</h1>
        <button class="icon-button" aria-label="Impostazioni" onClick=${() => setSettings(true)}>${icon(ICONS.settings)}</button>
      </div>
      <p class="status">
        <span>${toBuy.length ? `${toBuy.length} da comprare` : 'Niente da comprare'}</span>
        <span class=${offline ? 'sync offline' : 'sync'} role="status">${status}</span>
      </p>
      ${offline && html`<p class="notice">Quello che cambi resta sul telefono e parte appena torna la rete.</p>`}
    </header>

    <form class="field" onSubmit=${(e) => { e.preventDefault(); add(null); }}>
      <input ref=${field} type="text" value=${text} onInput=${(e) => { setText(e.target.value); setToast(null); }} onPaste=${paste}
        placeholder="Cerca o aggiungi" aria-label="Cerca o aggiungi" maxlength="80"
        autocomplete="off" autocapitalize="sentences" enterkeyhint="done" />
      ${text && html`<button type="button" class="icon-button" aria-label="Cancella il testo"
        onClick=${() => { setText(''); field.current.focus(); }}>${icon(ICONS.close, 20)}</button>`}
      ${toast && html`<div class="toast" role="status" onMouseDown=${(e) => e.preventDefault()}>
        <span>${toast.message}</span>
        ${toast.undo && html`<button type="button" onClick=${() => { toast.undo(); setToast(null); }}>Annulla</button>`}
      </div>`}
    </form>

    ${pasted ? html`<${Pasted} list=${pasted} onAdd=${addPasted} onCancel=${() => setPasted(null)} />`
      : itemId(text) ? html`<${Results} items=${items} text=${text} onAdd=${add} onEdit=${edit} onRemove=${remove} />`
      : html`<main>
          ${items.length === 0 && html`<p class="empty">${fresh
            ? 'La lista è vuota. Scrivi qui sopra la prima cosa da comprare, oppure incolla una lista copiata da Note o Promemoria: una riga, una voce.'
            : 'Non riesco a raggiungere la lista. Controlla la connessione e, se è il primo avvio, che il database Firestore esista (README, passo 3).'}</p>`}
          <section aria-label="Da comprare">
            ${byDept(toBuy, order).map((group) => html`<div key=${group.dept}>
              <h2 class="dept">${DEPTS[group.dept].name}</h2>
              <ul class="list">
                ${group.items.map((i) => html`<${Row} key=${i.id} item=${i} onTap=${tap} onEdit=${edit} onRemove=${remove} />`)}
              </ul>
            </div>`)}
          </section>
          ${bought.length > 0 && html`
            <button ref=${bar} class="bar" onClick=${jump}><span>Già comprati</span><span>${bought.length}</span></button>
            <ul class="list bought" aria-label="Già comprati">
              ${bought.map((i) => html`<${Row} key=${i.id} item=${i} onTap=${tap} onEdit=${edit} onRemove=${remove} />`)}
            </ul>`}
        </main>`}

    ${editing && html`<${EditSheet} key=${editing.id} item=${editing} items=${items} order=${order} onClose=${() => setEditingId(null)} onRemove=${remove} />`}
    ${settings && html`<${Sheet} title="Impostazioni" onClose=${() => setSettings(false)}>
      <div>
        <h3>Ordine dei reparti</h3>
        <p class="hint">Trascinali nell’ordine in cui li incontrate al supermercato. Vale su tutti e due i telefoni.</p>
      </div>
      <${DeptOrder} order=${order} />
      <div>
        <h3>Account</h3>
        <p class="hint">${user.email}</p>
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
