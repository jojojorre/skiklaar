// Trainingslogica: puur, zonder DOM, zodat test.js ze kan controleren.
const Plan = (() => {
  // ---- datums (altijd lokaal, 12u 's middags zodat zomertijd niets verschuift)
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12) }
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const add = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5)
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n))

  const AREAS = { knie: 'Knie', schouder: 'Schouder', rug: 'Onderrug', enkel: 'Enkel', heup: 'Heup of lies', pols: 'Pols' }
  const PLACES = { ...AREAS, anders: 'Ergens anders' }
  // Pijn op deze plekken remt sprongen en beenwerk. Schouder en pols doen dat niet.
  const LOWER = ['knie', 'enkel', 'heup', 'rug', 'anders']
  const PHASES = ['Basis', 'Opbouw', 'Piek', 'Fris worden']

  // stress: {gebied: n} = niet kiezen als de klacht daar ernst n of hoger heeft (1 = licht, 2 = matig of vaak, 3 = erg)
  // need: nodig materiaal, 'gym' = enkel in de fitness. side = per kant. sec = tijd in plaats van herhalingen.
  // imp: schok bij landing, 1 = geen echte sprong, 3 = zwaarste.
  const X = [
    // knie-dominant
    { id: 'stoelsquat', slot: 'squat', lv: 1, stress: { knie: 3, heup: 3 }, n: 'Squat tot op stoel', how: 'Zak in 3 tellen tot je de stoel net raakt en sta recht op. Knieën wijzen in de richting van je tenen.' },
    { id: 'temposquat', slot: 'squat', lv: 2, stress: { knie: 3, heup: 3, enkel: 3, rug: 3 }, n: 'Trage squat', how: 'Zak in 4 tellen, wacht 1 tel onderaan, kom vlot omhoog. Ga maar zo diep als pijnvrij lukt.' },
    { id: 'goblet', slot: 'squat', lv: 2, need: 'gewicht', stress: { knie: 3, heup: 3, enkel: 3, rug: 2, schouder: 3, pols: 3 }, n: 'Goblet squat', how: 'Hou een gewicht tegen je borst. Zak in 3 tellen, borst trots, hele voet op de grond.' },
    { id: 'legpress', slot: 'squat', lv: 1, need: 'gym', stress: { knie: 2, heup: 3, rug: 3, enkel: 3 }, n: 'Leg press', how: 'Laat het gewicht in 3 tellen zakken. Strek je knieën niet volledig op slot.' },
    { id: 'backsquat', slot: 'squat', lv: 3, need: 'gym', adult: 1, stress: { knie: 2, schouder: 1, rug: 1, heup: 2, enkel: 2, pols: 2 }, n: 'Squat met halterstang', how: 'Zak gecontroleerd met een stevige romp. Gebruik de veiligheidsstangen.' },
    // één been
    { id: 'steunsplit', slot: 'single', lv: 1, side: 1, stress: { knie: 3, heup: 3, enkel: 3 }, n: 'Split squat met steun', how: 'Hou een muur of stoel vast. Zak recht naar beneden, je voorste hiel blijft staan.' },
    { id: 'achterlunge', slot: 'single', lv: 2, side: 1, stress: { knie: 3, heup: 3, enkel: 3 }, n: 'Uitvalspas naar achter', how: 'Stap naar achter, zak rustig en duw je terug met je voorste been.' },
    { id: 'stepup', slot: 'single', lv: 2, side: 1, stress: { knie: 3, heup: 3, enkel: 3 }, n: 'Step-up op trede', how: 'Zet je hele voet op de trede en duw jezelf omhoog zonder af te zetten met je andere been.' },
    { id: 'bulgaars', slot: 'single', lv: 3, side: 1, stress: { knie: 2, heup: 2, enkel: 2 }, n: 'Bulgaarse split squat', how: 'Achterste voet op een bank of zetel. Zak in 3 tellen, romp licht naar voor.' },
    // remmend en volhouden: de skibocht
    { id: 'wallsit', slot: 'rem', lv: 1, sec: [30, 45, 60], stress: { knie: 3, heup: 3 }, n: 'Muurzit', how: 'Rug tegen de muur. Doet je knie pijn, ga dan hoger zitten. Blijf rustig ademen.' },
    { id: 'stepdown', slot: 'rem', lv: 2, side: 1, stress: { knie: 2, heup: 3, enkel: 3 }, n: 'Trage step-down', how: 'Sta op een trede en laat je andere hiel in 4 tellen naar de grond zakken. Je knie valt niet naar binnen.' },
    { id: 'tuckhold', slot: 'rem', lv: 2, sec: [25, 35, 45], stress: { knie: 2, rug: 2, heup: 3, enkel: 3 }, n: 'Skihouding volhouden', how: 'Ga in lage skihouding staan en verplaats je gewicht traag van links naar rechts.' },
    { id: 'skatersquat', slot: 'rem', lv: 3, side: 1, stress: { knie: 1, heup: 2, enkel: 2, rug: 3 }, n: 'Skater squat', how: 'Zak op één been in 4 tellen tot je achterste knie een kussen raakt.' },
    // achterketen
    { id: 'bridge', slot: 'hinge', lv: 1, stress: { rug: 3, heup: 3 }, n: 'Heupbrug', how: 'Duw door je hielen en knijp je bilspieren bovenaan 2 tellen samen.' },
    { id: 'bridge1', slot: 'hinge', lv: 2, side: 1, stress: { rug: 3, heup: 3, knie: 3 }, n: 'Heupbrug op één been', how: 'Hou je bekken recht. Je voelt je hamstrings werken, niet je onderrug.' },
    { id: 'rdl', slot: 'hinge', lv: 2, need: 'gewicht', stress: { rug: 2, heup: 3, schouder: 3, pols: 3 }, n: 'Roemeense deadlift met dumbbells', how: 'Duw je heupen naar achter met een rechte rug tot je rek voelt in je hamstrings.' },
    { id: 'legcurl', slot: 'hinge', lv: 1, need: 'gym', stress: { knie: 3 }, n: 'Leg curl', how: 'Buig vlot en laat het gewicht in 4 tellen terugkomen.' },
    { id: 'slidecurl', slot: 'hinge', lv: 3, stress: { knie: 3, heup: 2, rug: 3 }, n: 'Hamstring slide op sokken', how: 'Lig in heupbrug op een gladde vloer. Schuif je hielen traag weg en trek ze terug.' },
    { id: 'rdlbar', slot: 'hinge', lv: 3, need: 'gym', adult: 1, stress: { rug: 1, heup: 2, schouder: 2, pols: 2 }, n: 'Roemeense deadlift met stang', how: 'Stang dicht bij je benen, rug recht, traag omlaag.' },
    // zijkant heup en lies
    { id: 'abductie', slot: 'zij', lv: 1, side: 1, stress: { heup: 3 }, n: 'Been heffen in zijlig', how: 'Tenen iets naar beneden, been licht naar achter, traag omhoog en omlaag.' },
    { id: 'monster', slot: 'zij', lv: 2, need: 'band', stress: { heup: 2, knie: 3, enkel: 3 }, n: 'Zijwaarts stappen met band', how: 'Band net boven je knieën. Blijf laag en hou spanning op de band.' },
    { id: 'zijlunge', slot: 'zij', lv: 2, side: 1, stress: { knie: 2, heup: 1, enkel: 3 }, n: 'Zijwaartse uitvalspas', how: 'Stap breed opzij, heup naar achter, andere been gestrekt. Duw je krachtig terug.' },
    // lies: stuurt de knie in de bocht
    { id: 'knijp', slot: 'lies', lv: 1, sec: [20, 30, 30], stress: { heup: 2, knie: 3 }, n: 'Kussen knijpen', how: 'Lig op je rug met gebogen knieën en een kussen ertussen. Knijp stevig maar pijnvrij en adem door.' },
    { id: 'copen', slot: 'lies', lv: 2, side: 1, sec: [15, 15, 20], stress: { schouder: 1, knie: 2, heup: 1, rug: 3, pols: 3 }, n: 'Zijplank met knie op stoel', how: 'Leun op je elleboog, bovenste knie op een stoel. Til je heupen op en trek je onderste been bij.' },
    // onderbeen: druk houden in de skischoen
    { id: 'scheen', slot: 'onderbeen', lv: 1, stress: { enkel: 3 }, n: 'Tenen optrekken tegen de muur', how: 'Leun met je rug tegen de muur, voeten een stap naar voor. Trek je tenen op en laat traag zakken.' },
    { id: 'kuit', slot: 'onderbeen', lv: 1, stress: { enkel: 3, knie: 3 }, n: 'Kuitheffen met gebogen knieën', how: 'Hou een muur vast, knieën licht gebogen. Kom op je tenen en zak in 3 tellen.' },
    { id: 'kuit1', slot: 'onderbeen', lv: 2, side: 1, stress: { enkel: 2 }, n: 'Kuitheffen op één been', how: 'Hou een muur vast. Kom hoog op je tenen en zak in 3 tellen.' },
    // rugzijde van de romp, als tegengewicht voor de buikspieren
    { id: 'birddog', slot: 'rug', lv: 1, side: 1, stress: { rug: 3, schouder: 3, pols: 2, knie: 3 }, n: 'Bird dog', how: 'Op handen en knieën. Strek traag je tegenovergestelde arm en been zonder je heupen te draaien.' },
    { id: 'rughef', slot: 'rug', lv: 2, stress: { rug: 1 }, n: 'Rug heffen in buiklig', how: 'Handen naast je lichaam. Til je borst een klein stukje op en hou 2 tellen vast.' },
    { id: 'rugbank', slot: 'rug', lv: 1, need: 'gym', stress: { rug: 1 }, n: 'Rugstrekken op de bank', how: 'Zak rustig en kom terug tot je lichaam recht is, niet verder.' },
    // sprong en landing
    { id: 'snap', slot: 'sprong', lv: 1, imp: 1, stress: { knie: 3, enkel: 3, rug: 3, heup: 3 }, n: 'Snel zakken en stoppen', how: 'Sta op je tenen, zak bliksemsnel in landingshouding en sta meteen stil. Geen sprong.' },
    { id: 'stilleland', slot: 'sprong', lv: 2, imp: 2, stress: { knie: 2, enkel: 2, rug: 2, heup: 2 }, n: 'Kleine sprong, stille landing', how: 'Spring laag en land zo stil mogelijk. Heupen boven je voeten, 2 tellen stilstaan.' },
    { id: 'skaterhop', slot: 'sprong', lv: 2, imp: 2, side: 1, stress: { knie: 2, enkel: 1, heup: 1, rug: 2 }, n: 'Zijwaartse schaatssprong', how: 'Spring van been naar been en sta telkens 2 tellen stil voor je terugspringt.' },
    { id: 'dropland', slot: 'sprong', lv: 3, imp: 3, stress: { knie: 1, enkel: 1, rug: 1, heup: 1 }, n: 'Landing van lage bank', how: 'Stap van een stevige verhoging van 20 à 30 cm en land stil op twee voeten. Kwaliteit boven hoogte.' },
    // draaien voor het park
    { id: 'droogdraai', slot: 'draai', lv: 1, side: 1, stress: { knie: 3, enkel: 3, rug: 3, heup: 3 }, n: 'Droge rotatie', how: 'Kijk eerst, dan volgen schouders en heupen. Draai een kwart zonder sprong en stop in landingshouding.' },
    { id: 'draai90', slot: 'draai', lv: 2, imp: 2, side: 1, stress: { knie: 2, enkel: 1, rug: 2, heup: 2 }, n: 'Sprong met kwartdraai', how: 'Spring laag, draai 90 graden, land op twee voeten en sta stil. Oefen ook je slechte kant.' },
    { id: 'draai180', slot: 'draai', lv: 3, imp: 3, side: 1, stress: { knie: 1, enkel: 1, rug: 1, heup: 1 }, n: 'Sprong met halve draai', how: 'Kijk vroeg naar je landing, draai 180 graden en land zonder na te draaien.' },
    // balans
    { id: 'eenbeen', slot: 'balans', lv: 1, side: 1, sec: [30, 40, 45], stress: { knie: 3, enkel: 3, heup: 3 }, n: 'Op één been, hoofd draait', how: 'Knie licht gebogen. Draai je hoofd traag van links naar rechts.' },
    { id: 'reik', slot: 'balans', lv: 2, side: 1, stress: { knie: 2, enkel: 2, heup: 2 }, n: 'Reiken op één been', how: 'Tik met je vrije voet zo ver mogelijk naar voor, opzij en naar achter.' },
    { id: 'blind', slot: 'balans', lv: 3, side: 1, sec: [20, 30, 30], stress: { knie: 3, enkel: 2, heup: 3 }, n: 'Op één been, ogen dicht', how: 'Sta naast een muur die je kunt vastpakken. Blijf los in enkel en knie.' },
    // core
    { id: 'deadbug', slot: 'core', lv: 1, side: 1, stress: { schouder: 3, rug: 3 }, n: 'Dead bug', how: 'Onderrug tegen de grond. Strek traag je tegenovergestelde arm en been.' },
    { id: 'plank', slot: 'core', lv: 2, sec: [30, 40, 50], stress: { schouder: 2, rug: 3, pols: 3 }, n: 'Plank op onderarmen', how: 'Bilspieren aan, ribben omlaag. Stop zodra je rug doorzakt.' },
    { id: 'pallof', slot: 'core', lv: 2, side: 1, need: 'band', stress: { schouder: 3, pols: 3, rug: 3 }, n: 'Pallof press met band', how: 'Band opzij vastgemaakt. Duw je handen recht vooruit en laat je niet meedraaien.' },
    { id: 'cablerot', slot: 'core', lv: 3, side: 1, need: 'gym', stress: { rug: 1, schouder: 2, pols: 2, heup: 3 }, n: 'Rotatie aan de kabel', how: 'Draai vanuit je heupen en borst samen en rem de terugweg traag af.' },
    { id: 'zijplank', slot: 'core', lv: 3, side: 1, sec: [20, 30, 40], stress: { schouder: 1, rug: 3, pols: 3 }, n: 'Zijplank', how: 'Elleboog recht onder je schouder, heupen hoog, lichaam in één lijn.' },
    // schouder en bovenrug, bewust niets zwaars boven het hoofd
    { id: 'muurduw', slot: 'schouder', lv: 1, stress: { schouder: 3, pols: 2 }, n: 'Muur-push-up met uitduwen', how: 'Duw bovenaan je schouderbladen nog een stukje uit elkaar. Rustig en zonder pijn.' },
    { id: 'extrot', slot: 'schouder', lv: 1, side: 1, stress: { schouder: 3, pols: 3 }, n: 'Buitenrotatie in zijlig', how: 'Elleboog tegen je zij. Draai een flesje water of licht gewicht traag omhoog.' },
    { id: 'bandrow', slot: 'schouder', lv: 2, need: 'band', stress: { schouder: 3, pols: 3 }, n: 'Roeien met band', how: 'Trek je ellebogen langs je lichaam, schouders laag, 2 tellen vasthouden.' },
    { id: 'dbrow', slot: 'schouder', lv: 2, side: 1, need: 'gewicht', stress: { schouder: 3, pols: 2, rug: 3 }, n: 'Roeien met één arm', how: 'Steun op een bank. Trek je elleboog richting heup en laat traag zakken.' },
    { id: 'cablerow', slot: 'schouder', lv: 1, need: 'gym', stress: { schouder: 3, pols: 3, rug: 3 }, n: 'Roeien aan de kabel', how: 'Borst open, trek naar je navel en rem de terugweg 3 tellen af.' },
    { id: 'pushup', slot: 'schouder', lv: 3, stress: { schouder: 1, pols: 1 }, n: 'Push-up', how: 'Handen iets breder dan je schouders. Vanop je knieën mag ook.' },
    // hartslag omhoog zonder sprongen
    { id: 'schaduw', slot: 'motor', lv: 1, sec: [30, 40, 45], stress: { knie: 3, enkel: 3, heup: 3 }, n: 'Snel stappen op de plaats', how: 'Knieën hoog in stevig staptempo, armen mee, zonder te springen.' },
    { id: 'skibocht', slot: 'motor', lv: 2, sec: [30, 40, 45], stress: { knie: 2, enkel: 2, heup: 2, rug: 3 }, n: 'Skibocht-interval', how: 'Lage houding, snel zijwaarts verplaatsen zonder te springen, alsof je korte bochten maakt.' },
    { id: 'fietsint', slot: 'motor', lv: 2, sec: [40, 45, 45], need: 'gym', stress: { knie: 2, heup: 3 }, n: 'Interval op de fiets', how: 'Trap stevig door en trap in de rust rustig uit.' },
  ]

  // Engelse zoektermen geven veel betere filmpjes.
  const Q = { stoelsquat: 'box squat to chair', temposquat: 'tempo bodyweight squat', goblet: 'goblet squat', legpress: 'leg press', backsquat: 'back squat', steunsplit: 'supported split squat', achterlunge: 'reverse lunge', stepup: 'step up', bulgaars: 'bulgarian split squat', wallsit: 'wall sit', stepdown: 'eccentric step down', tuckhold: 'ski tuck hold', skatersquat: 'skater squat', bridge: 'glute bridge', bridge1: 'single leg glute bridge', rdl: 'dumbbell romanian deadlift', legcurl: 'leg curl machine', slidecurl: 'sliding hamstring curl', rdlbar: 'barbell romanian deadlift', abductie: 'side lying hip abduction', monster: 'lateral band walk', zijlunge: 'lateral lunge', knijp: 'adductor pillow squeeze', copen: 'short lever copenhagen plank', scheen: 'wall tibialis raise', kuit: 'bent knee calf raise', kuit1: 'single leg calf raise', birddog: 'bird dog', rughef: 'prone back extension', rugbank: 'back extension bench', snap: 'snap down landing drill', stilleland: 'jump and stick soft landing', skaterhop: 'skater hop stick', dropland: 'drop landing', droogdraai: 'ski 180 dryland rotation drill', draai90: '90 degree jump stick landing', draai180: '180 degree jump stick landing', eenbeen: 'single leg balance head turns', reik: 'y balance reach', blind: 'single leg balance eyes closed', deadbug: 'dead bug', plank: 'forearm plank', pallof: 'pallof press', cablerot: 'cable rotation', zijplank: 'side plank', muurduw: 'wall push up plus', extrot: 'side lying external rotation', bandrow: 'band row', dbrow: 'one arm dumbbell row', cablerow: 'seated cable row', pushup: 'push up', schaduw: 'high knee march', skibocht: 'lateral shuffle ski conditioning', fietsint: 'stationary bike intervals' }

  const WARM = ['1 minuut stevig stappen op de plaats', '10 rustige squats', '8 uitvalspassen per kant, met steun als dat nodig is', '10 beenzwaaien per been', '10 kleine armcirkels, pijnvrij', '5 keer op je tenen en rustig zakken']
  const MOB = [
    ['Enkel: knie naar de muur', '10 keer per kant, je hiel blijft staan. Helpt je om diep in je skischoen te zakken.'],
    ['Heupbuiger in uitvalspas', '40 seconden per kant, bilspier aangespannen.'],
    ['Heupen draaien in 90/90-zit', '8 keer per kant, traag van links naar rechts.'],
    ['Bovenrug open draaien', '8 keer per kant, op handen en knieën of in zijlig.'],
    ['Lies: wiegen in kikkerhouding', '10 keer traag naar achter en terug.'],
    ['Hamstrings', '40 seconden per kant, been op een stoel, rug lang.'],
  ]

  const TYPES = {
    kracht: { n: 'Beenkracht', slots: ['squat', 'hinge', 'core', 'schouder', 'single', 'zij'] },
    sprong: { n: 'Sprong en landing', slots: ['sprong', 'balans', 'single', 'onderbeen', 'core', 'hinge', 'schouder'] },
    skibenen: { n: 'Skibenen', slots: ['rem', 'hinge', 'motor', 'lies', 'core', 'schouder'] },
    conditie: { n: 'Rustige conditie', slots: [] },
  }

  const DEF = { days: [1, 3, 5, 0] }

  // Alles wat van buiten komt (formulier, opslag, back-upcode) gaat hierdoor.
  function clean(p, today) {
    p = p && typeof p === 'object' ? p : {}
    const date = (v, d) => /^\d{4}-\d{2}-\d{2}$/.test(v) && iso(parse(v)) === v ? v : d
    const num = (v, d, a, b) => v === '' || v == null || !Number.isFinite(+v) ? d : clamp(Math.round(+v), a, b)
    const pain = {}
    for (const k in AREAS) pain[k] = num(p.pain?.[k], 0, 0, 2)
    const days = Array.isArray(p.days) ? [...new Set(p.days.map(Number))].filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : []
    const start = date(p.start, today)
    let depart = date(p.depart, add(today, 35))
    if (diff(start, depart) > 365) depart = add(start, 365)
    return {
      name: String(p.name ?? '').slice(0, 30), start, depart,
      skiDays: num(p.skiDays, 6, 1, 60), age: num(p.age, '', 8, 99), exp: num(p.exp, 0, 0, 2), park: num(p.park, 50, 0, 100),
      days: days.length ? days : DEF.days, hour: /^([01]\d|2[0-3]):[0-5]\d$/.test(p.hour) ? p.hour : '18:00',
      min: num(p.min, 40, 20, 75), place: p.place === 'gym' ? 'gym' : 'thuis',
      gear: ['band', 'gewicht'].filter(g => Array.isArray(p.gear) && p.gear.includes(g)), pain,
      kneeFlag: p.kneeFlag === true, shoulderFlag: p.shoulderFlag === true, run: num(p.run, 0, 0, 120),
    }
  }

  // De agenda: hoogstens 3 zware sessies per 7 dagen, nooit twee dagen na elkaar.
  // logs = {datum: log}. Wat gedaan is blijft staan, ook als je trainingsdagen later veranderen.
  function schedule(p, logs = {}) {
    const D = diff(p.start, p.depart), taper = D >= 21 ? 6 : D >= 10 ? 4 : 2, build = Math.max(1, D - taper)
    const out = [], heavy = []
    let rot = 0
    const order = ['kracht', 'sprong', 'skibenen']
    for (let i = 0; i < D; i++) {
      const date = add(p.start, i)
      const done = logs[date]
      if (!done && !p.days.includes(parse(date).getDay())) continue
      const left = D - i, f = i / build
      const phase = left <= taper ? 3 : f < .4 ? 0 : f < .75 ? 1 : 2
      const ok = left > 1 && !heavy.some(h => i - h < 2) && heavy.filter(h => i - h < 7).length < 3
      const type = done ? done.type : ok ? order[rot % 3] : 'conditie'
      out.push({ date, phase, left, type, round: Math.floor(rot / 3) })
      if (type !== 'conditie') { heavy.push(i); rot++ }
    }
    return out
  }

  const newest = logs => [...logs].sort((a, b) => a.at < b.at ? 1 : -1)

  const cleanPains = o => Object.fromEntries(Object.keys(PLACES).map(k => [k, clamp(Math.round(+Object(o)[k]) || 0, 0, 10)]).filter(([, v]) => v))
  // Oude trainingen kenden nog geen plek: die tellen als 'ergens anders'.
  const pains = l => l.pains || (l.pain ? { anders: l.pain } : {})
  const worse = l => l.morning === 'erger' ? l.worse?.length ? l.worse : ['anders'] : []
  const score = (l, k) => Math.max(l.now?.[k] || 0, worse(l).includes(k) ? 10 : pains(l)[k] || 0)
  const low = l => Math.max(...LOWER.map(k => score(l, k)))
  // Pijn van nu komt bovenop de laatste training. Zo kan een extra melding nooit een andere plek versoepelen.
  const reports = (logs, now) => { const [a, ...rest] = newest(logs); return now && Object.keys(now).length ? [{ ...a, now }, ...rest] : a ? [a, ...rest] : [] }

  // Wat je vorige trainingen en je pijn van nu betekenen voor de volgende.
  function adapt(logs, now) {
    const l = newest(logs), rep = reports(logs, now), top = rep[0]
    // Alleen echte trainingen tellen als bewijs dat je meer aankunt, een wandeling niet.
    const two = l.filter(x => x.type !== 'conditie').slice(0, 2)
    const calm = two.length === 2 && two.every(x => low(x) <= 2) && (!top || low(top) <= 2)
    const r = { sets: 0, lv: 0, jump: rep.slice(0, 3).some(x => low(x) >= 6) ? 1 : 9, calm, why: '' }
    if (!top) return r
    if (low(top) >= 6) return { ...r, sets: -1, lv: -1, jump: 0, why: 'Je gaf erge pijn aan. Deze training is lichter en zonder sprongen.' }
    if (low(top) >= 3) return { ...r, jump: 1 }
    if (l[0]?.rpe >= 9) return { ...r, sets: -1, why: 'Je vorige training was heel zwaar. Deze is wat korter.' }
    if (calm && two.every(x => x.rpe <= 5 && x.mode === 'vol')) return { ...r, lv: 1, why: 'Je vorige twee trainingen gingen vlot. Deze is een stap moeilijker.' }
    return r
  }

  // Ernst per gebied, 0 tot 3. Het profiel is de ondergrens. Elke training zonder pijn daar haalt er 1 af.
  function severity(p, logs = [], now, date) {
    const s = { ...p.pain }
    if (p.kneeFlag) s.knie = 2
    if (p.shoulderFlag) s.schouder = 2
    reports(logs, now).slice(0, 3).forEach((l, i) => {
      const old = l.at && date && diff(l.at.slice(0, 10), date) > 14
      for (const k in AREAS) { const v = old ? l.now?.[k] || 0 : score(l, k); s[k] = Math.max(s[k], (v >= 6 ? 3 : v >= 3 ? 2 : v ? 1 : 0) - i) }
    })
    return s
  }

  // In gewone taal: wat doet deze pijn met je training?
  function effects(p, logs, now, date) {
    const base = severity(p), sev = severity(p, logs, now, date), out = []
    for (const k in AREAS) if (sev[k] > base[k]) out.push(`<b>${AREAS[k]}:</b> ` + (LOWER.includes(k)
      ? ['', 'zware oefeningen voor dit gebied vallen weg en sprongen blijven klein.', 'geen echte sprongen en alleen lichte oefeningen voor dit gebied.', 'geen sprongen en geen oefeningen die dit gebied duidelijk belasten.'][sev[k]]
      : ['', 'zware steunoefeningen vallen weg.', 'alleen lichte oefeningen voor dit gebied.', 'geen oefeningen die dit gebied duidelijk belasten.'][sev[k]] + ' Je sprongen en beentraining veranderen hierdoor niet, behalve oefeningen waarbij je iets vasthoudt.'))
    const x = reports(logs, now)[0], v = x ? score(x, 'anders') : 0
    if (v >= 3) out.push(`<b>Ergens anders:</b> de app weet niet welke oefeningen dit raken. ${v >= 6 ? 'Alles wordt lichter en er zijn geen sprongen.' : 'Er zijn geen echte sprongen.'} Sla over wat pijn doet.`)
    return out
  }

  // Je niveau volgt wat je echt deed, niet alleen de kalender.
  function reached(s, logs) {
    const n = logs.filter(x => x.type !== 'conditie').length
    return Math.min(s.phase, 2, n >= 5 ? 2 : n >= 2 ? 1 : 0)
  }

  function limits(p, s, a) {
    const sev = a.sev || severity(p), ph = s.ph ?? Math.min(s.phase, 2)
    const lv = clamp(1 + Math.floor((p.exp + ph) / 2) + a.lv, 1, 3)
    const sore = Math.max(sev.knie, sev.enkel, sev.rug, sev.heup)
    let jump = p.exp === 0 && ph === 0 ? 1 : ph === 2 && p.exp > 0 ? 3 : 2
    if (sore === 1) jump = ph >= 1 && a.calm ? 2 : 1
    if (sore === 2 || s.left <= 3) jump = 1
    if (sore === 3) jump = 0
    return { sev, lv: p.kneeFlag ? 1 : lv, jump: p.kneeFlag ? 0 : Math.min(jump, a.jump) }
  }

  // In de fitness krijgen toestellen voorrang op thuisoefeningen.
  const rank = x => x.lv + (x.need === 'gym' ? 1.5 : 0)

  function options(slot, p, s, a, place) {
    const L = limits(p, s, a), has = n => !n || place === 'gym' || p.gear.includes(n)
    const jumpy = slot === 'sprong' || slot === 'draai'
    if (jumpy && L.jump === 0) return options('balans', p, s, a, place)
    return X.filter(x => x.slot === slot && has(x.need) && !(x.adult && p.age !== '' && p.age < 16) && x.lv <= (jumpy ? L.jump : L.lv)
      && !Object.entries(x.stress || {}).some(([k, n]) => L.sev[k] >= n)).sort((m, n) => rank(n) - rank(m))
  }

  function dose(x, p, s, a) {
    const ph = s.ph, step = s.phase === 3 ? 3 : ph
    let sets = Math.max(1, (x.slot === 'motor' ? [4, 5, 6, 3] : [2, 3, 3, 2])[step] + a.sets)
    // In de fase waarin de oefeningen zwaarder worden, komen er niet ook nog sets bij.
    if ((p.exp === 0 && step === 2 || p.exp === 1 && step === 1) && x.slot !== 'motor') sets = Math.min(sets, 2)
    if (s.phase === 3 && sets > 1 && !['squat', 'rem', 'motor'].includes(x.slot)) sets = 1
    const heavy = ['squat', 'single', 'hinge', 'rem'].includes(x.slot)
    const text = x.sec ? `${x.sec[ph]} sec` : x.id === 'reik' ? '5 rondjes' : x.imp ? `${s.phase === 3 ? 3 : 5} keer` : ['10 à 12 keer', '8 à 12 keer', '8 à 10 keer', '8 keer'][step]
    const rest = x.imp ? 60 : heavy ? 75 : 30
    const work = (x.sec ? x.sec[ph] : x.imp ? 20 : 35) * (x.side ? 2 : 1)
    return { sets, text: text + (x.side ? ' per kant' : ''), sec: x.sec?.[ph] || 0, rest, work }
  }

  // mode: vol | tien | vijf. swaps: {plaats in de lijst: aantal keer gewisseld}
  function session(p, s, logs, { place = p.place, mode = 'vol', swaps = {}, now } = {}) {
    const a = adapt(logs, now), fx = effects(p, logs, now, s.date)
    a.sev = severity(p, logs, now, s.date)
    s = { ...s, ph: reached(s, logs) }
    if (!a.why && s.type !== 'conditie' && s.ph < Math.min(s.phase, 2)) a.why = 'Je hebt nog niet zoveel trainingen gedaan. We bouwen rustig op vanaf waar jij staat.'
    if (s.type === 'conditie') return { ...cardio(p, s, a, logs), why: a.why, fx, name: TYPES.conditie.n }
    // Korte versies hebben geen opwarming, dus ook geen echte sprongen.
    if (mode !== 'vol') a.jump = Math.min(a.jump, 1)
    // Om de beurt: buik of rug, buitenkant heup of lies.
    const odd = s.round % 2, turn = { kracht: odd ? { core: 'rug', zij: 'lies' } : {}, skibenen: odd ? { lies: 'zij' } : {} }[s.type] || {}
    let slots = TYPES[s.type].slots.map(x => turn[x] || x)
    if (s.type === 'sprong' && p.park >= 40) slots.splice(1, 0, 'draai')
    if (a.sev.schouder) { slots = slots.filter(x => x !== 'schouder'); slots.splice(2, 0, 'schouder') }
    const full = mode === 'vol', max = full ? 9 : mode === 'tien' ? 5 : 3, budget = (p.min - 8) * 60
    const items = []
    let time = 0
    slots.forEach((slot, i) => {
      if (items.length >= max) return
      const get = k => options(k, p, s, a, place).filter(x => !items.some(y => y.id === x.id))
      // Valt een plek weg door pijn, neem dan de tegenhanger of rompwerk.
      let free = get(slot)
      for (const k of [{ lies: 'zij', zij: 'lies' }[slot], 'core', 'rug']) if (!free.length) free = get(k)
      if (!free.length) return
      const x = free[Math.abs(swaps[i] | 0) % free.length], d = dose(x, p, s, a)
      if (!full) { d.sets = 1; d.rest = 15 }
      const cost = () => d.sets * (d.work + d.rest)
      // Krap in tijd: eerst sets schrappen, dan pas oefeningen.
      while (full && d.sets > 1 && time + cost() > budget) d.sets--
      if (full && time + cost() > budget && items.length >= 3) return
      time += cost()
      items.push({ ...x, ...d, i, q: Q[x.id], more: free.length > 1 })
    })
    const name = s.type === 'sprong' && limits(p, s, a).jump === 0 ? 'Balans en romp, zonder sprongen' : TYPES[s.type].n
    // Te veel plekken met erge pijn: dan is trainen geen goed idee.
    if (items.length < 2) return { items: [], rest: true, minutes: 0, why: a.why, fx, name: 'Rust' }
    const reserve = ['Stop elke set met 3 herhalingen over.', 'Stop elke set met 2 à 3 herhalingen over.', 'Stop elke set met 2 herhalingen over.', 'Hou het vlot en licht. Je mag niet moe worden.'][s.phase === 3 ? 3 : s.ph]
    return { items, minutes: Math.round(time / 60) + (full ? 8 : 1), reserve, why: a.why, fx, name }
  }

  // Lopen: hooguit 10% langer dan het langste loopje van de laatste 30 dagen dat je echt deed.
  // De rest van de tijd vul je aan met wandelen, zodat je hart genoeg werk krijgt.
  function cardio(p, s, a, logs) {
    const sev = a.sev, sore = sev.knie || sev.enkel || sev.heup || sev.rug > 1 || a.jump < 2
    const bad = Math.max(sev.knie, sev.enkel, sev.heup, sev.rug) === 3 || a.jump === 0, kinds = sev.schouder > 1 ? 'fietsen of stevig wandelen' : 'fietsen, zwemmen of stevig wandelen'
    const runs = logs.filter(x => x.run > 0 && diff(x.at.slice(0, 10), s.date) <= 30)
    const best = Math.max(p.run, ...runs.map(x => x.run)), cap = Math.min(p.min, Math.max(45, p.run))
    const run = sore ? 0 : s.phase === 3 ? Math.min(20, Math.max(best, 10)) : Math.min(cap, best < 10 ? 10 : Math.floor(best * 1.1))
    const minutes = Math.max(run, Math.min(p.min, s.phase === 3 ? 20 : [30, 35, 40][s.ph]))
    const how = p.run >= 10 ? 'op een tempo waarop je nog volzinnen kunt praten' : runs.length >= 3 ? 'met telkens 1 minuut lopen en 1 minuut stappen' : 'met telkens 1 minuut lopen en 2 minuten stappen'
    return {
      items: [], cardio: true, minutes, run,
      text: bad ? `Je hebt erge pijn. Neem gerust rust. Wil je toch bewegen, kies dan rustig ${kinds}, en alleen als het geen pijn doet.`
        : sore ? `Kies ${kinds}. Lopen mag als het pijnvrij gaat, maar niet langer dan je laatste pijnvrije loopje.`
        : `Loop ${run} minuten, ${how}.${minutes > run ? ` Wandel daarna stevig verder tot je aan ${minutes} minuten zit.` : ''} Geen zin in lopen? Fietsen telt even goed.`,
    }
  }

  function advice(p, logs, now) {
    if (p.kneeFlag) return 'Je knie zwelt, blokkeert of zakt door. Laat dat door een arts of kinesist bekijken voor je sprongen traint of gaat skiën. Tot dan krijg je hier geen sprongen.'
    const l = reports(logs, now).slice(0, 3)
    const hit = Object.keys(PLACES).find(k => l[0] && score(l[0], k) >= 6 || l.filter(x => score(x, k) >= 4).length >= 2)
    if (hit) return `Je geeft erge of terugkerende pijn aan (${PLACES[hit].toLowerCase()}). Vraag een kinesist of arts om ernaar te kijken voor je verder opbouwt.`
    if (p.shoulderFlag) return 'Je schouder schoot ooit uit de kom. Vraag een kinesist welke oefeningen veilig zijn, zeker als je in het park rijdt.'
    if (Object.values(p.pain).some(v => v)) return 'Heb je pijn waarvan je de oorzaak niet kent? Laat ze voor je vertrek bekijken door een kinesist. Deze app stelt geen diagnose.'
    return ''
  }

  return { WARM, MOB, TYPES, PHASES, AREAS, PLACES, cleanPains, effects, parse, iso, add, diff, clean, schedule, adapt, reached, limits, session, advice, severity }
})()
if (typeof module !== 'undefined') module.exports = Plan
