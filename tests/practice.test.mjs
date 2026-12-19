import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  demo,
  lineFor,
  drafts,
  issue,
  balance,
  total,
  transactions,
  overlaps,
  dateAt,
  monday,
} from '../src/praxis/model.ts'

const rates = { single: 8000, group: 7000 }
const day = '2027-01-02'
test('Einzeltermine, Gruppenpreis pro Person und Abrechnungsrhythmus', () => {
  const s = demo(rates, day)
  assert.equal(s.clients.length, 25)
  const [single, monthly] = s.clients
  const v = s.visits.find((v) => v.date === day)
  assert.equal(lineFor(v, single, rates).amount, 12000)
  const group = { ...v, people: [single.id, monthly.id], minutes: 120, done: true }
  assert.equal(lineFor(group, { ...single, rate: 5000 }, rates).amount, 14000)
  s.bills = []
  s.visits = [
    group,
    { ...group, id: 'b', date: '2027-01-30' },
    { ...group, id: 'c', date: '2026-12-31' },
    { ...v, id: 'd' },
  ]
  const result = drafts(s, rates)
  assert.equal(result.length, 5)
  const { person, lines } = result.find((d) => d.lines.length === 2)
  assert.equal(person.id, monthly.id)
  const bill = issue(s, person, lines, '2027-01-31')
  s.bills.push(bill)
  assert.equal(drafts(s, rates).length, 4)
  assert.equal(total(bill), 28000)
  bill.cancelled = true
  assert.equal(drafts(s, rates).length, 5)
})
test('Eingänge erst nach Zahlung erfassen und ausgestellte Rechnung unverändert lassen', () => {
  const s = demo(rates, day)
  const { person, lines } = drafts(s, rates)[0]
  const bill = issue(s, person, lines, day)
  const before = transactions(s).length
  s.bills.push(bill)
  s.settings.tax = 8.1
  person.rate = 1200
  assert.equal(bill.tax, 0)
  assert.equal(transactions(s).length, before)
  bill.payments.push({ amount: 1000, date: day })
  assert.equal(balance(bill), total(bill) - 1000)
  bill.payments.push({ amount: balance(bill), date: day })
  assert.equal(balance(bill), 0)
  assert.equal(transactions(s).length, before + 2)
})
test('Kalender und Terminüberschneidungen', () => {
  const s = demo(rates, day)
  const v = s.visits.find((v) => v.date === day)
  assert.equal(monday(day), '2026-12-28')
  assert.equal(dateAt(day, -2), '2026-12-31')
  assert.ok(!overlaps(s.visits, v))
  assert.ok(overlaps([v], { ...v, time: '10:29', id: 'new' }))
  assert.ok(!overlaps([v], { ...v, time: '10:30', id: 'new' }))
})
