const fs = require('fs'),
  vm = require('vm');
const raw = JSON.parse(fs.readFileSync(require('path').join(__dirname, 'sheets.json'), 'utf8'));
const conv = v => (v && v.__date ? new Date(v.__date) : v);
const store = {};
for (const [n, rows] of Object.entries(raw)) store[n] = rows.map(r => r.map(conv));
// Einstellungen: set folder ids
store['Einstellungen'].forEach(r => {
  if (r[0] === 'bilder_ordner_id') r[1] = 'FB';
  if (r[0] === 'info_ordner_id') r[1] = 'FI';
  if (r[0] === 'benachrichtigung_email') r[1] = 'kasse@example.org';
});
const norm = v => (typeof v === 'string' && v.startsWith("'") ? v.slice(1) : v);
class Range {
  constructor(sh, r, c, nr, nc) {
    Object.assign(this, { sh, r, c, nr, nc });
  }
  getValues() {
    const o = [];
    for (let i = 0; i < this.nr; i++) {
      const row = this.sh.d[this.r - 1 + i] || [];
      o.push(Array.from({ length: this.nc }, (_, j) => row[this.c - 1 + j] ?? ''));
    }
    return o;
  }
  setValues(v) {
    v.forEach((row, i) => {
      const R = this.r - 1 + i;
      this.sh.d[R] = this.sh.d[R] || [];
      row.forEach((x, j) => (this.sh.d[R][this.c - 1 + j] = norm(x)));
    });
  }
  setValue(x) {
    this.setValues([[x]]);
  }
  clearContent() {
    for (let i = 0; i < this.nr; i++) {
      const row = this.sh.d[this.r - 1 + i];
      if (row) for (let j = 0; j < this.nc; j++) row[this.c - 1 + j] = '';
    }
  }
}
class Sheet {
  constructor(n) {
    this.n = n;
    this.d = store[n];
  }
  getName() {
    return this.n;
  }
  setName(nn) {
    store[nn] = store[this.n];
    delete store[this.n];
    this.n = nn;
  }
  getLastColumn() {
    return Math.max(
      0,
      ...this.d.map(r => {
        let l = 0;
        (r || []).forEach((v, i) => {
          if (v !== '' && v != null) l = i + 1;
        });
        return l;
      })
    );
  }
  deleteRow(r) {
    this.d.splice(r - 1, 1);
  }
  getLastRow() {
    let l = 0;
    this.d.forEach((r, i) => {
      if (r && r.some(v => v !== '' && v != null)) l = i + 1;
    });
    return l;
  }
  getDataRange() {
    const w = Math.max(...this.d.map(r => r.length));
    return new Range(this, 1, 1, this.getLastRow(), w);
  }
  getRange(r, c, nr = 1, nc = 1) {
    return new Range(this, r, c, nr, nc);
  }
}
const files = {
  FB: [
    { n: 'holzstern_gross.jpg', m: 'image/jpeg', size: 1000 },
    { n: 'plaetzchen.jpg', m: 'image/jpeg', size: 500000 }
  ],
  FI: [
    { n: 'holzstern_detail.jpg', m: 'image/jpeg', size: 2000 },
    { n: 'holzstern_anleitung.pdf', m: 'application/pdf', size: 9000 }
  ]
};
const blob = (m, size) => ({ getBytes: () => new Array(size).fill(1), getContentType: () => m });
const mails = [];
const cacheStore = {};
let kopien = 0;
const _files = files;
const ctx = {
  console,
  JSON,
  Math,
  Date,
  String,
  Number,
  Array,
  Object,
  isNaN,
  parseFloat,
  Error,
  RegExp,
  SpreadsheetApp: {
    getActive: () => ({
      getSheetByName: n => (store[n] ? new Sheet(n) : null),
      insertSheet: n => {
        store[n] = [];
        return new Sheet(n);
      },
      deleteSheet: sh => {
        delete store[sh.n];
      },
      getUrl: () => 'https://sheet',
      getName: () => 'Kasse',
      copy: name => {
        kopien++;
        const snap = JSON.parse(JSON.stringify(store));
        return {
          getUrl: () => 'https://kopie/' + name,
          getSheetByName: n => (snap[n] ? { getLastRow: () => snap[n].filter(r => r && r.some(v => v !== '' && v != null)).length } : null)
        };
      }
    }),
    flush() {}
  },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ setMimeType: () => ({ body: s }) }) },
  LockService: {
    getScriptLock: () => ({
      waitLock() {},
      tryLock() {
        return true;
      },
      releaseLock() {}
    })
  },
  CacheService: {
    getScriptCache: () => ({
      get: k => (cacheStore[k] === undefined ? null : cacheStore[k]),
      put: (k, v) => {
        cacheStore[k] = v;
      },
      remove: k => {
        delete cacheStore[k];
      }
    })
  },
  Utilities: {
    DigestAlgorithm: { SHA_256: 'sha256', MD5: 'md5' },
    Charset: { UTF_8: 'utf8' },
    computeDigest: (alg, str) => Array.from(require('crypto').createHash(alg).update(str, 'utf8').digest()).map(b => (b > 127 ? b - 256 : b)),
    getUuid: () => require('crypto').randomUUID(),
    newBlob: (bytes, mime, name) => ({ bytes, mime, name }),
    base64Decode: b => Array.from(Buffer.from(b, 'base64')),
    formatDate: (d, tz, f) =>
      f === 'yyyy-MM-dd'
        ? new Intl.DateTimeFormat('sv-SE', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
        : f === 'HH:mm'
          ? new Intl.DateTimeFormat('de-DE', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(d)
          : 'STAMP',
    base64Encode: b => 'B64:' + b.length
  },
  DriveApp: {
    Access: { ANYONE_WITH_LINK: 'link' },
    Permission: { VIEW: 'view' },
    createFolder: n => {
      const id = 'NEU_' + n.replace(/\W/g, '');
      files[id] = [];
      return { getId: () => id };
    },
    getFolderById: id => {
      const l = files[id].slice();
      return {
        createFile: b => {
          files[id].push({ n: b.name, m: b.mime, size: b.bytes.length });
          return {
            setSharing: (a, p) => {
              files[id].at(-1).shared = a;
            }
          };
        },
        getFiles: () => ({
          hasNext: () => l.length > 0,
          next: () => {
            const f = l.shift();
            return { getName: () => f.n, getId: () => 'ID_' + f.n, getMimeType: () => f.m, getLastUpdated: () => new Date(1700000000000) };
          }
        })
      };
    },
    getFileById: id => {
      const f = Object.values(files)
        .flat()
        .find(x => 'ID_' + x.n === id);
      return { getBlob: () => blob(f.m, f.size), getThumbnail: () => blob('image/png', 20000) };
    }
  },
  MailApp: { sendEmail: (...a) => mails.push(a) }
};
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(require('path').join(__dirname, '../../schnittstelle/Code.gs'), 'utf8') + '\nthis.__api = {doGet, doPost, test};',
  ctx
);
const call = (p, post) => {
  vm.runInContext('for (const k in cache_) delete cache_[k];', ctx);
  const r = post ? ctx.__api.doPost({ parameter: {}, postData: { contents: JSON.stringify(p) } }) : ctx.__api.doGet({ parameter: p });
  return JSON.parse(r.body);
};
module.exports = { call, store, mails, ctx, files, cacheStore, kopien: () => kopien };
