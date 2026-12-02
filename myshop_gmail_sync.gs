/**
 * MyShop — Google Apps Script pro automatickou synchronizaci objednávek z Gmailu
 * a kontrolu reálných cen u hlídače do Firebase Realtime Database.
 */
const FIREBASE_DB_URL = 'https://myshop-0c93c2969b22aecd-default-rtdb.europe-west1.firebasedatabase.app';
const FIREBASE_PATH = 'myshop';

function syncOrdersFromGmail() {
  const query = '(objednávka OR zásilka OR AlzaBox OR Zásilkovna OR "k vyzvednutí" OR "potvrzení objednávky") newer_than:14d';
  const threads = GmailApp.search(query, 0, 25);
  const state = fetchFirebaseState_();
  let changed = false;

  threads.forEach((thread) => {
    const messages = thread.getMessages();
    const msg = messages[messages.length - 1];
    const subject = msg.getSubject() || '';
    const from = msg.getFrom() || '';
    const body = msg.getPlainBody() || '';
    const dateIso = Utilities.formatDate(msg.getDate(), 'Europe/Prague', 'yyyy-MM-dd');

    const store = detectStore_(from, subject);
    if (!store) return;

    const orderNumMatch = (subject + ' ' + body).match(/(?:objednávk[ay]|číslo|order)[^0-9A-Z]{0,12}([0-9]{6,14})/i);
    const orderNumber = orderNumMatch ? orderNumMatch[1] : ('gm_' + thread.getId().slice(0, 8));

    const pinMatch = body.match(/(?:PIN|kód pro vyzvednutí|heslo k boxu)[^0-9]{0,12}([0-9]{4,8})/i);
    const pin = pinMatch ? pinMatch[1] : '';

    const priceMatch = body.match(/([0-9]{1,3}(?:[\s ][0-9]{3})*|[0-9]+)(?:[,.][0-9]{2})?\s*(?:Kč|CZK)/i);
    const price = priceMatch ? Number(priceMatch[1].replace(/[\s ]/g, '')) : 0;

    let status = 1;
    if (/vyzvednuto|doručeno/i.test(subject + ' ' + body)) status = 5;
    else if (pin || /připravena k vyzvednutí|uložena v/i.test(subject + ' ' + body)) status = 4;
    else if (/na cestě|předána dopravci|odeslána/i.test(subject + ' ' + body)) status = 3;

    const existing = state.orders.find((o) => o.orderNumber === orderNumber && o.store === store);
    if (existing) {
      if (status > existing.status) {
        existing.status = status;
        if (status === 5) {
          existing.pin = '';
          existing.deliveredDate = dateIso;
        } else if (pin) {
          existing.pin = pin;
        }
        changed = true;
      }
    } else if (price > 0 || pin) {
      state.orders.unshift({
        id: 'ord_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        title: subject.replace(/^(Re:|Fwd:)\s*/i, '').slice(0, 90),
        store: store,
        orderNumber: orderNumber,
        price: price,
        currency: 'CZK',
        status: status,
        orderDate: dateIso,
        deliveredDate: status === 5 ? dateIso : '',
        warrantyMonths: 24,
        carrier: /AlzaBox/i.test(body) ? 'AlzaBox' : (/Zásilkovna/i.test(body) ? 'Zásilkovna' : ''),
        tracking: '',
        pin: status === 5 ? '' : pin,
        location: '',
        image: '',
        url: ''
      });
      changed = true;
    }
  });

  if (changed) {
    saveFirebaseState_(state);
  }
}

function detectStore_(from, subject) {
  const s = (from + ' ' + subject).toLowerCase();
  if (s.includes('alza.cz')) return 'Alza.cz';
  if (s.includes('allegro')) return 'Allegro.cz';
  if (s.includes('amazon')) return 'Amazon';
  if (s.includes('aliexpress')) return 'AliExpress';
  if (s.includes('datart')) return 'DATART';
  if (s.includes('brainmarket')) return 'BrainMarket.cz';
  if (s.includes('notino')) return 'Notino.cz';
  if (s.includes('rokid')) return 'Rokid';
  return '';
}

function fetchFirebaseState_() {
  const url = FIREBASE_DB_URL.replace(/\/+$/, '') + '/' + FIREBASE_PATH + '.json';
  const res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  const data = JSON.parse(res.getContentText() || '{}') || {};
  return {
    orders: Array.isArray(data.orders) ? data.orders : [],
    watchdogs: Array.isArray(data.watchdogs) ? data.watchdogs : [],
    shopping: Array.isArray(data.shopping) ? data.shopping : []
  };
}

function saveFirebaseState_(state) {
  const url = FIREBASE_DB_URL.replace(/\/+$/, '') + '/' + FIREBASE_PATH + '.json';
  state.updatedAt = new Date().toISOString();
  UrlFetchApp.fetch(url, {
    method: 'put',
    contentType: 'application/json',
    payload: JSON.stringify(state)
  });
}
