// node test.js : controleert combinaties van profielen op veiligheid en tijd.
const assert = require('assert'), P = require('./plan.js')
const T = '2026-12-28'
let n = 0
const logSets = [[], [{ at: '1', pain: 7, rpe: 6, mode: 'vol', type: 'kracht' }], Array.from({ length: 6 }, (_, i) => ({ at: '' + i, pain: 0, rpe: 4, mode: 'vol', type: 'kracht' }))]
for (const depart of ['2026-12-30', '2027-01-10', '2027-01-31', '2027-04-01'])
for (const days of [[2], [1, 3, 5, 0], [0, 1, 2, 3, 4, 5, 6]])
for (const exp of [0, 1, 2]) for (const min of [20, 40, 75]) for (const place of ['thuis', 'gym'])
for (const knie of [0, 1, 2]) for (const schouder of [0, 1, 2]) for (const kneeFlag of [false, true]) {
  const p = P.clean({ start: T, depart, days, exp, min, place, kneeFlag, pain: { knie, schouder } }, T)
  const sch = P.schedule(p), sev = P.severity(p)
  const heavy = sch.filter(s => s.type !== 'conditie').map(s => P.diff(T, s.date))
  heavy.forEach((h, i) => { if (i) assert(h - heavy[i - 1] >= 2); if (i > 2) assert(h - heavy[i - 3] >= 7) })
  for (const s of sch) {
    assert(s.date < depart)
    for (const logs of logSets) for (const mode of ['vol', 'tien', 'vijf']) {
      const w = P.session(p, s, logs, { mode }); n++
      if (w.cardio) { assert(w.minutes >= 20 && w.minutes <= 75 && w.run <= w.minutes); continue }
      assert(w.items.length >= 3, JSON.stringify([s, mode, w.items.length]))
      assert(w.minutes <= { vol: min + 1, tien: 11, vijf: 6 }[mode], `${mode} ${w.minutes} min bij ${min}`)
      assert.equal(new Set(w.items.map(x => x.id)).size, w.items.length)
      for (const x of w.items) {
        for (const k in x.stress || {}) assert(sev[k] < x.stress[k], x.id)
        if (kneeFlag || logs[0]?.pain >= 6) assert(!x.imp, 'geen sprong ' + x.id)
        if (knie) assert((x.imp || 0) < 3)
        if (x.need) assert(place === 'gym')
        if (mode !== 'vol') assert((x.imp || 0) < 2)
        if (!logs.length) assert((x.imp || 0) < 3, 'zwaarste sprong zonder training')
        assert(x.q, 'zoekterm ' + x.id)
      }
    }
  }
}
// kapotte invoer
const bad = P.clean({ depart: '2027-02-31', days: 'x', min: 'abc', pain: null, name: 5 }, T)
assert.equal(bad.depart, P.add(T, 35)); assert.equal(bad.min, 40); assert.equal(bad.name, '5')
P.clean(null, T)
// kniepijn: pas kleine sprongen na twee rustige trainingen
const k = P.clean({ start: T, pain: { knie: 1 }, exp: 1 }, T)
assert.equal(P.limits(k, { phase: 1, left: 15 }, P.adapt([])).jump, 1)
assert.equal(P.limits(k, { phase: 1, left: 15 }, P.adapt(logSets[2])).jump, 2)
// een wandeling is geen bewijs dat je mag springen of zwaarder mag
const walk = [1, 2].map(i => ({ at: '' + i, pain: 0, rpe: 2, mode: 'vol', type: 'conditie' }))
assert.equal(P.limits(k, { phase: 1, left: 15 }, P.adapt(walk)).jump, 1); assert.equal(P.adapt(walk).lv, 0)
// na erge pijn komen zware sprongen niet meteen terug
assert.equal(P.adapt([{ at: '1', pain: 7, rpe: 5, type: 'kracht' }, { at: '2', pain: 0, rpe: 5, type: 'kracht' }]).jump, 1)
// gedane training blijft in het schema na wijzigen van dagen
assert(P.schedule(P.clean({ start: T, days: [2, 4] }, T), { [T]: { type: 'sprong' } }).some(s => s.date === T && s.type === 'sprong'))
// lopen stijgt alleen na echte loopjes
const run = l => P.session(P.clean({ start: T, exp: 1 }, T), { date: '2027-01-20', phase: 1, type: 'conditie' }, l).run
assert.equal(run([]), 10); assert.equal(run([{ at: '2027-01-10T10', run: 20, pain: 0, rpe: 5, type: 'conditie' }]), 22)
assert.equal(run([{ at: '2026-12-01T10', run: 20, pain: 0, rpe: 5, type: 'conditie' }]), 10)
// jonger dan 16: geen halterstang; foute wisselwaarde crasht niet
for (const s of P.schedule(P.clean({ start: T, exp: 2, age: 15, place: 'gym' }, T))) for (const x of P.session(P.clean({ start: T, exp: 2, age: 15, place: 'gym' }, T), s, logSets[2], { swaps: { 0: 'abc', 1: -3 } }).items) assert(!x.adult)
// ---- pijn per plek
const lg = (at, pains, x) => ({ at, pains, pain: Math.max(0, ...Object.values(pains)), rpe: 6, mode: 'vol', type: 'kracht', ...x })
const good = Array.from({ length: 6 }, (_, i) => lg('2027-01-0' + (i + 1), {})), base = P.clean({ start: T, exp: 1 }, T), S1 = { date: '2027-01-13', phase: 1, left: 17, type: 'sprong', round: 1 }
const legs = w => w.items.filter(x => ['sprong', 'draai', 'single', 'balans', 'onderbeen'].includes(x.slot)).map(x => x.id + x.sets).join()
// schouderpijn laat sprongen en benen ongemoeid, maar haalt schouderwerk weg
const w0 = P.session(base, S1, good), wS = P.session(base, S1, good, { now: { schouder: 8 } })
assert.equal(legs(w0), legs(wS)); assert(w0.items.some(x => x.imp > 1)); assert(!wS.items.some(x => x.slot === 'schouder')); assert(wS.fx[0].includes('Schouder'))
// kniepijn haalt sprongen weg en laat de schouder staan
const wK = P.session(base, S1, good, { now: { knie: 8 } })
assert(!wK.items.some(x => x.imp || x.stress.knie)); assert(wK.items.some(x => x.slot === 'schouder'))
// elke training zonder pijn haalt één stap ernst weg
const h = [...good, lg('2027-01-08', { knie: 7 })], sv = l => P.severity(base, l, {}, '2027-01-13').knie
assert.equal(sv(h), 3); h.push(lg('2027-01-10', {})); assert.equal(sv(h), 2); h.push(lg('2027-01-12', {})); assert.equal(sv(h), 1); h.push(lg('2027-01-13', {})); assert.equal(sv(h), 0)
// 's ochtends erger, oude logs zonder plek, overal pijn
assert.equal(P.severity(base, [lg('2027-01-12', { knie: 2 }, { morning: 'erger', worse: ['knie'] })], {}, '2027-01-13').knie, 3)
assert.equal(P.adapt([{ at: '1', pain: 7, rpe: 5, type: 'kracht' }]).jump, 0)
assert(P.session(base, S1, good, { now: { knie: 9, schouder: 9, rug: 9, enkel: 9, heup: 9, pols: 9 } }).rest)
// extra pijn melden versoepelt nooit een andere plek
for (const k in P.AREAS) for (const v of [2, 4, 8]) for (const e of Object.keys(P.PLACES)) {
  const l = [...good, lg('2027-01-12', { [k]: v })], a = P.severity(base, l, {}, '2027-01-13'), b = P.severity(base, l, { [e]: 5 }, '2027-01-13')
  for (const x in P.AREAS) assert(b[x] >= a[x], x); assert(P.adapt(l, { [e]: 5 }).jump <= P.adapt(l).jump)
}
let m = 0
for (const exp of [0, 1, 2]) for (const place of ['thuis', 'gym']) for (const a of Object.keys(P.PLACES)) for (const b of Object.keys(P.PLACES)) for (const v of [2, 4, 8]) for (const mode of ['vol', 'tien', 'vijf']) {
  const p = P.clean({ start: T, exp, place, days: [1, 3, 5, 0] }, T), now = { [a]: v, [b]: v }, sev = P.severity(p, good, now, S1.date)
  for (const s of P.schedule(p)) {
    const w = P.session(p, s, good, { now, mode }); m++
    if (w.cardio || w.rest) continue
    if (a === b) assert(w.items.length >= 3, `${a} ${v} ${s.type} ${place} ${mode}: ${w.items.length}`)
    for (const x of w.items) for (const k in x.stress) assert(sev[k] < x.stress[k], x.id)
    if (v === 8 && [a, b].some(k => !['schouder', 'pols'].includes(k))) assert(!w.items.some(x => x.imp))
  }
}
console.log(m, 'trainingen met pijn gecontroleerd')
console.log(n, 'trainingen gecontroleerd, alles in orde')
const show = P.clean({ start: T, exp: 1, pain: { knie: 1, schouder: 1 } }, T)
const done = []
for (const s of P.schedule(show)) { const w = P.session(show, s, done); done.push({ at: s.date, pain: 1, rpe: 6, mode: 'vol', type: s.type }); console.log(s.date, P.PHASES[s.phase], s.type, w.minutes + ' min', w.items.map(x => `${x.id} ${x.sets}x`).join(', ')) }
