import React, { lazy, Suspense, useState } from 'react'
import { Check, Download, Plus } from 'lucide-react'
import {
  total,
  status,
  balance,
  display,
  cents,
  today,
  transactions,
  month,
  monthName,
  dateAt,
  money,
  id,
  type Bill,
  type State,
} from './model'
const DocumentPanel = lazy(() => import('./DocumentPanel'))
export function Summary({ s, period }: { s: State; period: string }) {
  const rows = transactions(s).filter((t) => t.date.startsWith(period))
  const incoming = rows.reduce((a, t) => a + Math.max(t.amount, 0), 0)
  const outgoing = rows.reduce((a, t) => a - Math.min(t.amount, 0), 0)
  return (
    <div className="metrics">
      {['Einnahmen', 'Ausgaben', 'Überschuss'].map((label, i) => (
        <div key={i}>
          <small>{label}</small>
          <strong>{money([incoming, outgoing, incoming - outgoing][i])}</strong>
        </div>
      ))}
    </div>
  )
}
export function Finance({
  s,
  save,
  stats,
}: {
  s: State
  save: (patch: Partial<State>) => void
  stats: boolean
}) {
  const [period, pick] = useState(month(today()))
  const all = transactions(s)
  const rows = all.filter((t) => t.date.startsWith(period))
  const months = Array.from(new Set([month(today()), ...all.map((t) => month(t.date))]))
    .sort()
    .reverse()
  const years = Array.from(new Set(months.map((t) => t.slice(0, 4))))
  const done = s.visits.filter((v) => v.done && v.date.startsWith(period))
  const end = period.length === 4 ? period + '-12-31' : dateAt(period + '-01', -1, 1)
  const amount = s.settings.assets + all.filter((t) => t.date <= end).reduce((a, t) => a + t.amount, 0)
  const outstanding = s.bills
    .filter((b) => !b.cancelled && b.date <= end)
    .reduce((a, b) => a + total(b) - b.payments.reduce((r, p) => (p.date <= end ? r + p.amount : r), 0), 0)
  function exportCsv() {
    const values = [
      ['Datum', 'Buchung', 'CHF'],
      ...rows.map((t) => [t.date, t.title, (t.amount / 100).toFixed(2)]),
    ]
    const csv = values
      .map((cols) =>
        cols
          .map(
            (c) =>
              '"' + (/^[=+@\-\s]/.test(c) && isNaN(Number(c)) ? "'" : '') + c.replaceAll('"', '""') + '"',
          )
          .join(';'),
      )
      .join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv' }))
    link.download = 'Atelier-' + period + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  return (
    <div className="stack">
      <div className="between">
        <select
          className="period"
          aria-label="Zeitraum"
          value={period}
          onChange={(e) => pick(e.target.value)}
        >
          {months.map((m) => (
            <option value={m} key={m}>
              {monthName(m + '-01')}
            </option>
          ))}
          {years.map((y) => (
            <option value={y} key={y}>
              Ganzes Jahr {y}
            </option>
          ))}
        </select>
        <button className="link" onClick={exportCsv}>
          <Download /> CSV
        </button>
      </div>
      <Summary s={s} period={period} />
      {stats ? (
        <section className="card stack">
          <h2>Deine Sitzungen</h2>
          <p>
            {done.length} abgeschlossene Termine ·{' '}
            {(done.reduce((a, v) => a + v.minutes, 0) / 60).toLocaleString('de-CH', {
              maximumFractionDigits: 2,
            })}{' '}
            Stunden · {new Set(done.flatMap((v) => v.people)).size} Personen
          </p>
          {['LOM', 'POM', 'Erstgespräch', 'Selbsterfahrung'].map((name) => {
            const n = done.filter((v) => v.method === name).length
            return (
              <div key={name}>
                <div className="between">
                  <b>{name}</b>
                  {n}
                </div>
                <progress max={done.length || 1} value={n} />
              </div>
            )
          })}
        </section>
      ) : (
        <>
          <section className="card stack">
            <h2>Buchung erfassen</h2>
            <form
              className="booking"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                const date = String(f.get('date'))
                const row = {
                  id: id(),
                  date,
                  amount: cents(String(f.get('amount'))) * Number(f.get('sign')),
                  title: String(f.get('title')),
                }
                save({ bookings: [row, ...s.bookings] })
                pick(month(date))
                e.currentTarget.reset()
              }}
            >
              <select aria-label="Buchungsart" name="sign">
                <option value="-1">Ausgabe</option>
                <option value="1">Einnahme</option>
              </select>
              <input
                required
                aria-label="Datum"
                type="date"
                name="date"
                defaultValue={today()}
                max={today()}
              />
              <input
                required
                aria-label="Beschreibung"
                placeholder="z. B. Malfarben"
                name="title"
                maxLength={120}
              />
              <input
                required
                type="number"
                aria-label="Betrag"
                name="amount"
                step=".01"
                min=".01"
                max="999999"
                placeholder="CHF"
              />
              <button className="primary">
                <Plus />
                Erfassen
              </button>
            </form>
          </section>
          <section className="card">
            <h2>Vermögensübersicht</h2>
            <p className="muted py-3">
              Bis {display(end)} · Anfangsbestand plus alle erfassten Geldbewegungen
            </p>
            <div className="between">
              <span>Kasse und Bank</span>
              <b>{money(amount)}</b>
            </div>
            <div className="between">
              <span>Offene Forderungen</span>
              <b>{money(outstanding)}</b>
            </div>
          </section>
        </>
      )}
      <section className="card">
        <h2>Geldbewegungen</h2>
        {rows.map((t) => (
          <div key={t.id} className="row between">
            <div>
              <b>{t.title}</b>
              <small>{display(t.date)}</small>
            </div>
            <strong className={t.amount < 0 ? 'red' : 'green'}>{money(t.amount)}</strong>
          </div>
        ))}
      </section>
    </div>
  )
}
export function BillDetails({ b, address, save }: { b: Bill; address: string; save: (bill: Bill) => void }) {
  const left = balance(b)
  const [error, warn] = useState('')
  return (
    <>
      <div className="between">
        <div>
          <b>{b.recipient}</b>
          <small>{b.address}</small>
        </div>
        <span className="tag cobalt">{status(b)}</span>
      </div>
      <small>
        Erstellt am {display(b.date)} · Fällig am {display(b.due)}
      </small>
      <div>
        {b.lines.map((l) => (
          <div className="row between" key={l.visit}>
            <div>
              {l.group ? 'Kleingruppe' : 'Einzeltermin'}
              <small>
                {display(l.date)} · {l.minutes} Min. · {money(l.rate)}/h
              </small>
            </div>
            <b>{money(l.amount)}</b>
          </div>
        ))}
      </div>
      <h3 className="between">
        Total <span>{money(total(b))}</span>
      </h3>
      {b.tax > 0 && <small>inkl. {b.tax} % MWST</small>}
      {b.payments.map((p, i) => (
        <div className="between" key={i}>
          <span>Eingang {display(p.date)}</span>
          {money(p.amount)}
        </div>
      ))}
      {!b.cancelled && (
        <>
          <Suspense fallback="Vorschau lädt …">
            <DocumentPanel b={b} address={address} />
          </Suspense>
          {left > 0 && (
            <form
              key={left}
              className="hint stack"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                const amount = cents(String(f.get('amount')))
                if (!amount || amount > left) return warn('Bitte prüfe den Betrag.')
                save({ ...b, payments: [...b.payments, { date: String(f.get('date')), amount }] })
              }}
            >
              <b>Offen · {money(left)}</b>
              <div className="pair">
                <label>
                  Zahlung am
                  <input name="date" type="date" defaultValue={today()} min={b.date} max={today()} required />
                </label>
                <label>
                  Betrag in CHF
                  <input
                    name="amount"
                    type="number"
                    step=".01"
                    min=".01"
                    max={left / 100}
                    defaultValue={left / 100}
                    required
                  />
                </label>
              </div>
              {error && <p role="alert">{error}</p>}
              <button className="primary">
                <Check />
                Zahlung erfassen
              </button>
            </form>
          )}
          {!b.payments.length && (
            <button
              className="red"
              onClick={() => {
                if (confirm('Rechnung stornieren und Termine wieder zur Abrechnung freigeben?'))
                  save({ ...b, cancelled: true })
              }}
            >
              Rechnung stornieren
            </button>
          )}
        </>
      )}
    </>
  )
}
