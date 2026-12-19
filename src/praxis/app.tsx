import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  NotebookPen,
  Phone,
  Plus,
  Search,
  Settings,
  Users,
  Wallet,
  X,
  Pencil,
} from 'lucide-react'
import {
  today,
  month,
  display,
  monthName,
  longDate,
  money,
  cents,
  demo,
  issue,
  drafts,
  balance,
  total,
  status,
  transactions,
  type State,
  type Client,
  type Visit,
  type Entry,
  type Bill,
} from './model'
import { Agenda, Avatar, Calendar } from './agenda'
import { Dialog, ClientForm, VisitForm, NoteForm } from './forms'
import { Finance, BillDetails } from './finance'

const root = document.getElementById('practice')!
const config = JSON.parse(root.dataset.settings!)
const rates = { single: cents(config.single), group: cents(config.group) }
const key = 'praxis-demo-1-' + root.dataset.session
const nav = [
  'Übersicht',
  'Kalender',
  'Klienten',
  'Rechnungen',
  'Finanzen',
  'Auswertungen',
  'Einstellungen',
] as const
const icons = [LayoutDashboard, CalendarDays, Users, FileText, Wallet, ChartNoAxesColumn, Settings]
type Screen = (typeof nav)[number]
type Panel =
  | { kind: 'person'; person?: Client }
  | { kind: 'visit'; date: string; visit?: Visit }
  | { kind: 'entry'; entry?: Entry }
  | { kind: 'bill'; id: string }
  | { kind: 'finished'; visit: Visit }
function initial(): State {
  try {
    const stored = sessionStorage.getItem(key)
    if (stored) return JSON.parse(stored)
  } catch {}
  return demo(rates)
}
async function api(action: string) {
  const res = await fetch('/api/' + action, {
    method: 'POST',
    headers: { 'X-Atelier': '1', 'Content-Type': 'application/json' },
    body: '{}',
  })
  if (!res.ok) throw Error()
  return res.json()
}
function leave() {
  try {
    sessionStorage.removeItem(key)
  } catch {}
  location.replace('/')
}
function App() {
  const [s, set] = useState(initial)
  const [page, change] = useState<Screen>('Übersicht')
  const [person, select] = useState(''),
    [query, search] = useState('')
  const [panel, show] = useState<Panel | null>(null)
  const [date, pick] = useState(today())
  const [menu, toggle] = useState(false)
  const [notice, say] = useState('')
  const [filter, choose] = useState('Alle')
  const [calls, count] = useState<number | null>(null)
  useEffect(() => {
    const esc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') toggle(false)
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])
  useEffect(() => {
    const check = () =>
      api('status')
        .then((r) => {
          if (!r.logged) leave()
        })
        .catch(() => say('Keine Verbindung.'))
    const timeout = setTimeout(leave, Math.max(0, Number(root.dataset.expires) - Date.now()))
    window.addEventListener('pageshow', check)
    window.addEventListener('focus', check)
    api('inbox')
      .then((list) => count(list.length))
      .catch(() => {})
    return () => {
      clearTimeout(timeout)
      window.removeEventListener('pageshow', check)
      window.removeEventListener('focus', check)
    }
  }, [])
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => say(''), 4200)
      return () => clearTimeout(id)
    }
  }, [notice])
  function save(patch: Partial<State>, message = 'Gespeichert') {
    const next = { ...s, ...patch }
    try {
      sessionStorage.setItem(key, JSON.stringify(next))
    } catch {
      alert(
        'Der Speicher dieses Tabs ist voll oder gesperrt. Bitte verwende kleinere Bilder oder erlaube den Browserspeicher.',
      )
      return false
    }
    set(next)
    say(message)
    return true
  }
  function go(p: Screen) {
    change(p)
    toggle(false)
    show(null)
    search('')
    select('')
    choose('Alle')
    window.scrollTo(0, 0)
    if (p === 'Übersicht') pick(today())
  }
  function open(i: string) {
    go('Klienten')
    select(i)
  }
  const client = (i: string) => s.clients.find((c) => c.id === i)!
  const current = client(person)
  const pending = drafts(s, rates)
  const list = s.bills.slice().reverse()
  const unpaid = list.filter((b) => balance(b) > 0)
  const due = unpaid.filter((b) => b.due < today())
  const thisMonth = month(today())
  const income = transactions(s)
    .filter((r) => r.date.startsWith(thisMonth) && r.amount > 0)
    .reduce((a, r) => a + r.amount, 0)
  const visits = s.visits.filter((v) => v.date === date)
  const add = (day: string) => show({ kind: 'visit', date: day })
  const edit = (visit: Visit) =>
    show(visit.done ? { kind: 'finished', visit } : { kind: 'visit', date: visit.date, visit })
  const bill = (id: string) => show({ kind: 'bill', id })
  function invoices(mode: string) {
    go('Rechnungen')
    choose(mode)
  }
  function rows(bills: Bill[]) {
    return bills.map((b) => (
      <button key={b.id} className="row w-full" onClick={() => bill(b.id)}>
        <div className="grow">
          <b>{client(b.person).name}</b>
          <small>
            {b.id} · {display(b.date)}
          </small>
        </div>
        <span
          className={'tag ' + (b.cancelled ? '' : !balance(b) ? 'mint' : b.due < today() ? 'rose' : 'ochre')}
        >
          {status(b)}
        </span>
        <strong>{money(total(b))}</strong>
        <ChevronRight size={17} />
      </button>
    ))
  }
  function ready(who = '', visit = '') {
    return pending
      .filter((d) => (!who || d.person.id === who) && (!visit || d.lines.some((l) => l.visit === visit)))
      .map((d) => {
        const b = issue(s, d.person, d.lines, today())
        return (
          <div className="row flex-wrap" key={b.person + d.lines[0].visit}>
            <div className="grow">
              <b>{d.person.name}</b>
              <small>
                {d.person.cycle === 'Einzeln'
                  ? display(d.lines[0].date)
                  : monthName(d.lines[0].date) + ' · ' + d.lines.length + ' Termin(e)'}
              </small>
            </div>
            <strong>{money(total(b))}</strong>
            <button
              className="outlineBtn"
              onClick={() => {
                if (save({ bills: [...s.bills, b] }, 'Musterrechnung erstellt')) bill(b.id)
              }}
            >
              Rechnung erstellen
            </button>
          </div>
        )
      })
  }
  const shown = list
    .filter((b) => filter === 'Alle' || (filter === 'Offen' ? balance(b) > 0 : status(b) === filter))
    .filter((b) => (client(b.person).name + ' ' + b.id).toLowerCase().includes(query.toLowerCase()))
  const searchBox = (placeholder: string) => (
    <label className="search">
      <Search size={18} />
      <input
        type="search"
        value={query}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => search(e.target.value)}
      />
    </label>
  )
  const home = page === 'Übersicht'
  const selectedBill = panel?.kind === 'bill' ? s.bills.find((b) => b.id === panel.id) : undefined
  const people = s.clients.filter((c) =>
    (c.name + ' ' + c.phone + ' ' + c.email).toLowerCase().includes(query.toLowerCase()),
  )
  const close = () => show(null)
  return (
    <div className="shell">
      <header className="mobile between">
        <button onClick={() => toggle(!menu)} aria-label="Menü" className="icon">
          <Menu />
        </button>
        <b>Meine Praxis</b>
        <a href="/" aria-label="Zur Webseite">
          <Globe size={19} />
        </a>
      </header>
      {menu && <button className="shade" aria-label="Menü schliessen" onClick={() => toggle(false)} />}
      <aside className={menu ? 'visible' : ''}>
        <div className="brand">
          <img src="/hand.svg" alt="" />
          <div>
            Meine Praxis<small>Maltherapie</small>
          </div>
          <button className="mobile icon" onClick={() => toggle(false)} aria-label="Schliessen">
            <X />
          </button>
        </div>
        <nav>
          {nav.map((n, i) => {
            const Icon = icons[i]
            return (
              <button key={n} aria-current={n === page ? 'page' : undefined} onClick={() => go(n)}>
                <Icon />
                {n}
                {i === 3 && pending.length > 0 && (
                  <span className="count" aria-hidden="true">
                    {pending.length}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
        <div className="foot">
          <a href="/">
            <Globe />
            Webseite bearbeiten
          </a>
          <div className="profile">
            <img src="/images/20.webp" alt="" />
            <div>
              <b>Michelle</b>
              <small>Hürlimann</small>
            </div>
            <button
              className="icon"
              title="Abmelden"
              aria-label="Abmelden"
              onClick={() =>
                api('logout')
                  .then(leave)
                  .catch(() => say('Abmelden fehlgeschlagen.'))
              }
            >
              <LogOut />
            </button>
          </div>
        </div>
      </aside>
      <main>
        <div className="topline">
          <button onClick={() => go('Einstellungen')} title="Demo zurücksetzen">
            <span>Demo</span> Nur Beispieldaten · in diesem Tab
          </button>
          <a href="/">
            <ArrowLeft size={16} /> Zur Webseite
          </a>
        </div>
        {current && (
          <button className="link mb-5" onClick={() => go('Klienten')}>
            <ArrowLeft />
            Alle Klienten
          </button>
        )}
        <div className="heading">
          <div>
            {(home || page === 'Kalender') && (
              <p className="date">
                {longDate(today())} {today().slice(0, 4)}
              </p>
            )}
            <h1>
              {home ? (
                <>
                  Hallo, <em>Michelle</em>
                </>
              ) : (
                current?.name || page
              )}
            </h1>
          </div>
          {page === 'Klienten' && !current ? (
            <button className="primary" onClick={() => show({ kind: 'person' })}>
              <Plus />
              Person erfassen
            </button>
          ) : (
            (home || page === 'Kalender' || current) && (
              <button className="primary" onClick={() => add(current ? today() : date)}>
                <Plus />
                Termin eintragen
              </button>
            )
          )}
        </div>
        {home && (
          <div className="metrics">
            <button onClick={() => go('Kalender')}>
              <small>
                <CalendarDays />
                Termine {date === today() ? 'heute' : display(date, { day: 'numeric', month: 'short' })}
              </small>
              <strong>
                {visits.length} <span>· {visits.reduce((a, v) => a + v.people.length, 0)} Personen</span>
              </strong>
            </button>
            <button onClick={() => invoices('Offen')}>
              <small>
                <FileText />
                Offene Rechnungen
              </small>
              <strong>{money(unpaid.reduce((a, b) => a + balance(b), 0))}</strong>
            </button>
            <button onClick={() => go('Finanzen')}>
              <small>
                <Wallet />
                Einnahmen · {display(today(), { month: 'long' })}
              </small>
              <strong>{money(income)}</strong>
            </button>
          </div>
        )}
        {(home || page === 'Kalender') && (
          <div className="columns">
            <Agenda
              date={date}
              setDate={pick}
              home={home}
              visits={s.visits}
              client={client}
              edit={edit}
              open={open}
              add={add}
              go={() => go('Kalender')}
            />
            <div className="stack">
              <Calendar date={date} setDate={pick} visits={s.visits} />
              <section className="card tasks">
                <h3>Zu erledigen</h3>
                <button onClick={() => invoices('Bereit')}>
                  <span className="count" aria-hidden="true">
                    {pending.length}
                  </span>
                  Abrechnungen bereit
                  <ArrowRight />
                </button>
                <button onClick={() => invoices('Überfällig')}>
                  <span className="count orange">{due.length}</span>Überfällige Rechnungen
                  <ArrowRight />
                </button>
                <a href="/?rueckrufe">
                  <Phone />
                  {calls === null ? '' : calls + ' '}Rückrufe der Webseite
                  <ArrowRight />
                </a>
              </section>
            </div>
          </div>
        )}
        {page === 'Klienten' && !current && (
          <section className="card">
            <div className="between flex-wrap gap-3 pb-3">
              <h2>Klientenkartei ({people.length})</h2>
              {searchBox('Name, Telefon oder E-Mail')}
            </div>
            {people.map((c) => (
              <button key={c.id} className="row w-full" onClick={() => open(c.id)}>
                <Avatar person={c} />
                <div className="grow">
                  <b>{c.name}</b>
                  <small>{c.phone || c.email}</small>
                </div>
                <span className="muted">{c.cycle === 'Einzeln' ? 'Pro Sitzung' : 'Monatlich'}</span>
                <ChevronRight size={18} />
              </button>
            ))}
            {!people.length && <p>Keine Person gefunden.</p>}
          </section>
        )}
        {current && (
          <div className="stack">
            <section className="card">
              <div className="between gap-4 flex-wrap">
                <div>
                  <h3>Kontaktdaten</h3>
                  <p>
                    {current.phone} · {current.email}
                  </p>
                  <small>{current.address}</small>
                </div>
                <div>
                  <h3>{current.cycle === 'Einzeln' ? 'Pro Sitzung' : 'Monatsrechnung'}</h3>
                  <small>{money(current.rate || rates.single)} / Stunde · einzeln</small>
                </div>
                <button className="outlineBtn" onClick={() => show({ kind: 'person', person: current })}>
                  <Pencil />
                  Bearbeiten
                </button>
              </div>
            </section>
            <div className="columns">
              <section className="card">
                <div className="between gap-3 flex-wrap">
                  <h2>Sitzungsverlauf</h2>
                  <button className="link" onClick={() => show({ kind: 'entry' })}>
                    <NotebookPen />
                    Notiz & Bild
                  </button>
                </div>
                {s.entries
                  .filter((e) => e.person === person)
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((e) => (
                    <button
                      key={e.id}
                      className="row note w-full"
                      onClick={() => show({ kind: 'entry', entry: e })}
                    >
                      {e.photo && <img src={e.photo} alt="Bild zur Sitzung" />}
                      <div>
                        <b>{display(e.date)}</b>
                        <p className="whitespace-pre-line">{e.text}</p>
                      </div>
                    </button>
                  ))}
                {!s.entries.some((e) => e.person === person) && (
                  <p className="muted pt-5">Noch keine Einträge.</p>
                )}
              </section>
              <section className="card">
                <h2>Termine</h2>
                {s.visits
                  .filter((v) => v.people.includes(person))
                  .sort(
                    (a, b) =>
                      Number(a.done) - Number(b.done) ||
                      (a.done ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)),
                  )
                  .map((v) => (
                    <button className="row w-full" key={v.id} onClick={() => edit(v)}>
                      <div className="grow">
                        <b>
                          {display(v.date)} · {v.time}
                        </b>
                        <small>
                          {v.method} · {v.minutes} Min.
                        </small>
                      </div>
                      {v.done ? <Check size={16} /> : <ChevronRight size={18} />}
                    </button>
                  ))}
              </section>
            </div>
            <section className="card">
              <h2>Abrechnung</h2>
              {ready(person)}
              {rows(list.filter((b) => b.person === person))}
            </section>
          </div>
        )}
        {page === 'Rechnungen' && (
          <div className="stack">
            <div className="between flex-wrap gap-3">
              <div className="switch flex-wrap">
                {['Alle', 'Bereit', 'Offen', 'Überfällig', 'Bezahlt'].map((f) => (
                  <button
                    key={f}
                    aria-pressed={f === filter}
                    onClick={() => {
                      choose(f)
                      search('')
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
              {filter !== 'Bereit' && searchBox('Name oder Nummer')}
            </div>
            {(filter === 'Bereit' || (filter === 'Alle' && !query && pending.length > 0)) && (
              <section className="card">
                <h2>Bereit zur Abrechnung</h2>
                <p className="muted py-2">
                  Monatsrechnungen erst erstellen, wenn alle Sitzungen des Monats erfasst sind.
                </p>
                {ready()}
                {!pending.length && <p>Alles abgerechnet.</p>}
              </section>
            )}
            {filter !== 'Bereit' && (
              <section className="card">
                <h2>Rechnungen ({shown.length})</h2>
                {rows(shown)}
                {!shown.length && <p className="pt-4">Keine passenden Rechnungen.</p>}
              </section>
            )}
          </div>
        )}
        {(page === 'Finanzen' || page === 'Auswertungen') && (
          <Finance key={page} s={s} save={save} stats={page === 'Auswertungen'} />
        )}
        {page === 'Einstellungen' && (
          <div className="stack">
            <section className="card stack">
              <h2>Tarife der Webseite</h2>
              <p>
                Einzeltermin {money(rates.single)} / Stunde · Kleingruppe {money(rates.group)} / Stunde und
                Person
              </p>
              <a className="link" href="/angebot/#preise">
                Auf der öffentlichen Webseite bearbeiten <ArrowRight />
              </a>
            </section>
            <form
              key={JSON.stringify(s.settings)}
              className="card stack"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                save({
                  settings: {
                    tax: Number(f.get('tax')),
                    term: Number(f.get('term')),
                    assets: cents(String(f.get('assets'))),
                  },
                })
              }}
            >
              <h2>Finanzen</h2>
              <div className="pair">
                <label>
                  Zahlungsfrist in Tagen
                  <input
                    type="number"
                    name="term"
                    defaultValue={s.settings.term}
                    required
                    min="1"
                    max="365"
                  />
                </label>
                <label>
                  Enthaltene MWST in % (0 = aus)
                  <input
                    type="number"
                    name="tax"
                    defaultValue={s.settings.tax}
                    required
                    min="0"
                    max="100"
                    step=".01"
                  />
                </label>
              </div>
              <small>
                Die Einstellung gilt für neu erstellte Musterrechnungen. Die Preise bleiben gleich.
              </small>
              <label>
                Anfangsbestand Kasse und Bank in CHF
                <input
                  type="number"
                  name="assets"
                  step=".01"
                  defaultValue={s.settings.assets / 100}
                  required
                />
              </label>
              <button className="primary">Einstellungen speichern</button>
            </form>
            <section className="card stack">
              <h2>Vorführung</h2>
              <p>
                Änderungen in der Praxis bleiben in diesem Tab bis zum Abmelden oder Schliessen. Bitte nur
                Testdaten verwenden. Änderungen im Website-Editor sind dagegen nach dem Speichern öffentlich.
              </p>
              <button
                className="outlineBtn"
                onClick={() => {
                  if (
                    confirm(
                      'Deine Änderungen in der Praxis verwerfen und die Beispieldaten neu erstellen?',
                    ) &&
                    save(demo(rates), 'Demo zurückgesetzt')
                  )
                    go('Übersicht')
                }}
              >
                Demodaten zurücksetzen
              </button>
            </section>
          </div>
        )}
      </main>
      {panel?.kind === 'person' && (
        <Dialog title={panel.person ? 'Kartei bearbeiten' : 'Person erfassen'} close={close}>
          <ClientForm
            person={panel.person}
            save={(p) => {
              if (
                save({
                  clients: panel.person ? s.clients.map((c) => (c.id === p.id ? p : c)) : [p, ...s.clients],
                })
              )
                open(p.id)
            }}
          />
        </Dialog>
      )}
      {panel?.kind === 'visit' && (
        <Dialog title={panel.visit ? 'Termin bearbeiten' : 'Termin eintragen'} close={close}>
          <VisitForm
            visit={panel.visit}
            s={s}
            person={person}
            day={panel.date}
            rates={rates}
            save={(v) => {
              if (
                save(
                  { visits: panel.visit ? s.visits.map((t) => (t.id === v.id ? v : t)) : [v, ...s.visits] },
                  v.done ? 'Termin abgeschlossen' : 'Termin gespeichert',
                )
              ) {
                pick(v.date)
                show(v.done ? { kind: 'finished', visit: v } : null)
              }
            }}
            remove={() => {
              if (save({ visits: s.visits.filter((v) => v.id !== panel.visit!.id) }, 'Termin gelöscht'))
                close()
            }}
          />
        </Dialog>
      )}
      {panel?.kind === 'finished' && (
        <Dialog title="Termin abgeschlossen" close={close}>
          <p>
            {display(panel.visit.date)} · {panel.visit.method} · {panel.visit.minutes} Minuten
          </p>
          {panel.visit.people.map((i) => (
            <button key={i} className="link" onClick={() => open(i)}>
              {client(i).name} · zur Kartei <ArrowRight />
            </button>
          ))}
          {panel.visit.people.some((i) => client(i).cycle === 'Monatlich') && (
            <small>
              Für die Monatsrechnung werden alle noch offenen Sitzungen desselben Monats zusammengefasst. Du
              kannst sie auch später unter „Rechnungen“ erstellen.
            </small>
          )}
          <div>
            {ready('', panel.visit.id)}
            {rows(list.filter((b) => !b.cancelled && b.lines.some((l) => l.visit === panel.visit.id)))}
          </div>
          <button className="outlineBtn" onClick={close}>
            Später weiter
          </button>
        </Dialog>
      )}
      {panel?.kind === 'entry' && (
        <Dialog title="Notiz & Bild" close={close}>
          <NoteForm
            person={person}
            entry={panel.entry}
            save={(e) => {
              if (save({ entries: [e, ...s.entries.filter((n) => n.id !== e.id)] })) close()
            }}
            remove={() => {
              if (save({ entries: s.entries.filter((e) => e.id !== panel.entry!.id) })) close()
            }}
          />
        </Dialog>
      )}
      {selectedBill && (
        <Dialog title={selectedBill.id} close={close}>
          <BillDetails
            b={selectedBill}
            address={config.street + ', ' + config.city}
            save={(b) => {
              if (
                save(
                  { bills: s.bills.map((old) => (old.id === b.id ? b : old)) },
                  b.cancelled ? 'Storniert' : 'Zahlung erfasst',
                )
              )
                close()
            }}
          />
        </Dialog>
      )}
      {notice && !panel && (
        <div role="status" className="toast">
          {notice}
        </div>
      )}
    </div>
  )
}
createRoot(root).render(<App />)
