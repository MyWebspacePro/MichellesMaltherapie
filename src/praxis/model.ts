export type Client = {
  id: string
  name: string
  email: string
  phone: string
  address: string
  recipient: string
  cycle: 'Einzeln' | 'Monatlich'
  rate: number
}
export type Visit = {
  id: string
  people: string[]
  date: string
  time: string
  minutes: number
  method: string
  done: boolean
}
export type Entry = { id: string; date: string; person: string; text: string; photo: string }
export type Line = {
  visit: string
  date: string
  group: boolean
  minutes: number
  rate: number
  amount: number
}
export type Payment = { date: string; amount: number }
export type Bill = {
  id: string
  person: string
  recipient: string
  address: string
  email: string
  date: string
  due: string
  lines: Line[]
  tax: number
  payments: Payment[]
  cancelled: boolean
}
export type Booking = Payment & { title: string; id: string }
export type Settings = { tax: number; term: number; assets: number }
export type State = {
  clients: Client[]
  visits: Visit[]
  entries: Entry[]
  bills: Bill[]
  bookings: Booking[]
  settings: Settings
}
export type Rates = { single: number; group: number }
export const id = () => crypto.randomUUID()
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
export const month = (d: string) => d.slice(0, 7)
export function dateAt(d: string, days = 0, months = 0) {
  const t = new Date(d + 'T12:00:00Z')
  t.setUTCMonth(t.getUTCMonth() + months)
  t.setUTCDate(t.getUTCDate() + days)
  return t.toISOString().slice(0, 10)
}
export const monday = (d: string) => dateAt(d, -((new Date(d).getUTCDay() + 6) % 7))
export const display = (
  d: string,
  options: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' },
) => new Date(d).toLocaleDateString('de-CH', { ...options, timeZone: 'UTC' })
export const longDate = (d: string) => display(d, { weekday: 'long', day: 'numeric', month: 'long' })
export const monthName = (d: string) => display(d, { month: 'long', year: 'numeric' })
export const money = (n: number) =>
  'CHF ' + (n / 100).toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const cents = (n: string) => Math.round(Number(n.replace(',', '.')) * 100)
export const at = (v: Visit) => Number(v.time.slice(0, 2)) * 60 + Number(v.time.slice(3))
export function overlaps(visits: Visit[], v: Visit) {
  return visits.some(
    (w) => w.id !== v.id && v.date === w.date && at(v) < at(w) + w.minutes && at(w) < at(v) + v.minutes,
  )
}
export const total = (bill: Bill) => bill.lines.reduce((sum, l) => sum + l.amount, 0)
export const balance = (b: Bill) =>
  b.cancelled ? 0 : total(b) - b.payments.reduce((sum, p) => sum + p.amount, 0)
export const status = (b: Bill) =>
  b.cancelled
    ? 'Storniert'
    : !balance(b)
      ? 'Bezahlt'
      : b.due < today()
        ? 'Überfällig'
        : b.payments.length
          ? 'Teilbezahlt'
          : 'Offen'
export function lineFor(v: Visit, person: Client, rates: Rates): Line {
  const group = v.people.length > 1
  const rate = group ? rates.group : person.rate || rates.single
  return {
    visit: v.id,
    date: v.date,
    group,
    minutes: v.minutes,
    rate,
    amount: Math.round((rate * v.minutes) / 60),
  }
}
export function drafts(s: State, rates: Rates) {
  const used = new Set(
    s.bills.filter((b) => !b.cancelled).flatMap((b) => b.lines.map((l) => b.person + ':' + l.visit)),
  )
  return s.clients.flatMap((person) => {
    const groups = new Map<string, Line[]>()
    for (const v of s.visits) {
      if (!v.done || !v.people.includes(person.id) || used.has(person.id + ':' + v.id)) continue
      const key = person.cycle === 'Einzeln' ? v.id : month(v.date)
      if (!groups.has(key)) groups.set(key, [])
      groups.get(key)!.push(lineFor(v, person, rates))
    }
    return Array.from(groups.values(), (lines) => ({
      person,
      lines: lines.sort((a, b) => a.date.localeCompare(b.date)),
    }))
  })
}
export function issue(s: State, person: Client, lines: Line[], date: string): Bill {
  return {
    id: 'D-' + date.slice(0, 4) + '-' + String(s.bills.length + 1).padStart(3, '0'),
    person: person.id,
    recipient: person.recipient || person.name,
    address: person.address,
    email: person.email,
    date,
    due: dateAt(date, s.settings.term),
    lines,
    tax: s.settings.tax,
    payments: [],
    cancelled: false,
  }
}
export function transactions(s: State) {
  return [
    ...s.bookings,
    ...s.bills.flatMap((b) =>
      b.payments.map((p, i) => ({ ...p, id: b.id + '-' + i, title: 'Zahlung ' + b.id })),
    ),
  ].sort((a, b) => b.date.localeCompare(a.date))
}
const names = [
  'Anna Keller',
  'Luca Meier',
  'Elena Brunner',
  'Jonas Widmer',
  'Nina Schmid',
  'Lea Frei',
  'Andrin Weber',
  'Mia Steiner',
  'David Baumann',
  'Lina Roth',
  'Emma Moser',
  'Noah Fuchs',
  'Livia Graf',
  'Theo Hess',
  'Aline Peter',
  'Sandro Wolf',
  'Elia Martin',
  'Lara Schuler',
  'Felix Huber',
  'Sofia Berger',
  'Nora Bachmann',
  'Elias Kunz',
  'Jana Koch',
  'Leo Hartmann',
  'Selin Vogel',
]
export function demo(rates: Rates, day = today()): State {
  const clients: Client[] = names.map((name, i) => ({
    id: String(i),
    name,
    email: 'atelier' + (i + 1) + '@example.invalid',
    phone: '000 000 00 ' + String(i + 1).padStart(2, '0'),
    address: 'Musterweg ' + (i + 1) + ', 8200 Schaffhausen',
    recipient: i === 7 ? 'Familie Steiner' : '',
    cycle: i % 3 === 1 ? 'Monatlich' : 'Einzeln',
    rate: 0,
  }))
  const s: State = {
    clients,
    visits: [],
    entries: [],
    bills: [],
    bookings: [],
    settings: { term: 30, tax: 0, assets: 250000 },
  }
  function visit(offset: number, time: string, i: number, group = false, done = false) {
    const v = {
      id: id(),
      date: dateAt(day, offset),
      time,
      people: group ? [i, i + 1, i + 2].map(String) : [String(i)],
      minutes: group ? 120 : 90,
      method: i % 2 ? 'POM' : 'LOM',
      done,
    }
    s.visits.push(v)
    return v
  }
  for (let offset = -85; offset < 15; offset++) {
    const date = dateAt(day, offset)
    if (!offset || [0, 6].includes(new Date(date).getUTCDay())) continue
    for (let j = 0; j < 2; j++) {
      const i = (100 + offset + j * 9) % 25
      visit(offset, j ? '14:00' : '09:00', i, false, offset < 0)
    }
  }
  // Seed invoices through the same billing rules as the interactive demo.
  for (const { person, lines } of drafts(s, rates).sort((a, b) =>
    a.lines.at(-1)!.date.localeCompare(b.lines.at(-1)!.date),
  )) {
    const last = lines.at(-1)!.date
    const monthly = person.cycle === 'Monatlich'
    if (last === dateAt(day, -1) || (monthly && month(last) === month(day))) continue
    const date = monthly ? dateAt(month(last) + '-01', -1, 1) : last
    const bill = issue(s, person, lines, date)
    if (date < dateAt(day, -5) && s.bills.length % 48 !== 13)
      bill.payments.push({ date: dateAt(date, 3), amount: total(bill) })
    s.bills.push(bill)
  }
  visit(0, '09:00', 0)
  visit(0, '11:00', 1)
  visit(0, '14:00', 2, true)
  visit(0, '17:00', 5)
  for (const [index, photo] of [19, 8, 10].entries()) {
    s.entries.push({
      id: id(),
      person: '0',
      date: dateAt(day, -7 * (index + 1)),
      text: [
        'Heute mit den Händen gemalt. Beim nächsten Mal wieder mit Grün beginnen.',
        'Mit zwei Farben und viel Platz auf dem Papier gearbeitet.',
        'Erstes Kennenlernen im Atelier.',
      ][index],
      photo: '/images/' + photo + '.webp',
    })
  }
  for (let i = 0; i < 25; i++)
    s.bookings.push({
      id: id(),
      date: dateAt(day, -i * 3),
      title: ['Gouachefarben', 'Ateliermiete', 'Papier & Kreide', 'Pinsel'][i % 4],
      amount: -[7850, 26000, 4750, 3200][i % 4],
    })
  return s
}
