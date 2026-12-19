import React, { useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Check, Plus } from 'lucide-react'
import {
  dateAt,
  display,
  monthName,
  month,
  monday,
  today,
  at,
  longDate,
  type Visit,
  type Client,
} from './model'
export function Avatar({ person }: { person: Client }) {
  const i = person.name.charCodeAt(0) + person.name.length
  return (
    <span className={'avatar tone' + (i % 4)}>
      {person.name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join('')}
    </span>
  )
}
export function Calendar({
  date,
  setDate,
  visits,
}: {
  date: string
  setDate: (d: string) => void
  visits: Visit[]
}) {
  const first = month(date) + '-01'
  const start = monday(first)
  const count = dateAt(start, 35) <= dateAt(first, -1, 1) ? 42 : 35
  const booked = new Set(visits.map((v) => v.date))
  return (
    <section className="card calendar">
      <div className="between">
        <h3>{monthName(date)}</h3>
        <div className="flex">
          <button className="icon" aria-label="Vormonat" onClick={() => setDate(dateAt(first, 0, -1))}>
            <ChevronLeft />
          </button>
          <button className="icon" aria-label="Folgender Monat" onClick={() => setDate(dateAt(first, 0, 1))}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="monthGrid">
        {'Mo Di Mi Do Fr Sa So'.split(' ').map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const d = dateAt(start, i)
          return (
            <button
              key={d}
              aria-label={display(d)}
              aria-pressed={d === date}
              className={
                (month(date) !== month(d) ? 'outside ' : '') +
                (booked.has(d) ? 'booked ' : '') +
                (today() === d ? 'today' : '')
              }
              onClick={() => setDate(d)}
            >
              {Number(d.slice(-2))}
            </button>
          )
        })}
      </div>
    </section>
  )
}
export function Agenda({
  date,
  setDate,
  visits,
  client,
  edit,
  open,
  add,
  home = false,
  go,
}: {
  date: string
  setDate: (d: string) => void
  visits: Visit[]
  client: (id: string) => Client
  edit: (v: Visit) => void
  open: (i: string) => void
  add: (d: string) => void
  home?: boolean
  go: () => void
}) {
  const [week, setWeek] = useState(false)
  const start = week ? monday(date) : date
  const days = Array.from({ length: week ? 7 : 1 }, (_, i) => dateAt(start, i))
  return (
    <section className="card agenda">
      <div className="between gap-3 flex-wrap">
        <h2>{week ? 'Wochenplan' : date === today() ? 'Heute im Atelier' : longDate(date)}</h2>
        {home ? (
          <button className="link" onClick={go}>
            Kalender <ArrowRight />
          </button>
        ) : (
          <div className="switch">
            <button aria-pressed={!week} onClick={() => setWeek(false)}>
              Tag
            </button>
            <button aria-pressed={week} onClick={() => setWeek(true)}>
              Woche
            </button>
          </div>
        )}
      </div>
      {!home && (
        <div className="between pt-4">
          <button className="icon" aria-label="Zurück" onClick={() => setDate(dateAt(date, week ? -7 : -1))}>
            <ChevronLeft />
          </button>
          <button className="link" onClick={() => setDate(today())}>
            Heute
          </button>
          <button className="icon" aria-label="Weiter" onClick={() => setDate(dateAt(date, week ? 7 : 1))}>
            <ChevronRight />
          </button>
        </div>
      )}
      {days.map((d) => {
        const list = visits.filter((v) => v.date === d).sort((a, b) => a.time.localeCompare(b.time))
        return (
          <div key={d}>
            {week && (
              <div className="between pt-6">
                <h3>{longDate(d)}</h3>
                <button className="icon" aria-label="Termin hinzufügen" onClick={() => add(d)}>
                  <Plus />
                </button>
              </div>
            )}
            {!list.length && <p className="muted py-5">Keine Termine geplant.</p>}
            {list.map((v) => {
              const p = client(v.people[0]),
                group = v.people.length > 1,
                end = at(v) + v.minutes
              return (
                <div className="slot" key={v.id}>
                  <div className="time">
                    <b>{v.time}</b>
                    <small>
                      {String(Math.floor(end / 60)).padStart(2, '0')}:{String(end % 60).padStart(2, '0')}
                    </small>
                  </div>
                  <button onClick={() => (group ? edit(v) : open(p.id))} className="person">
                    <span
                      className={'stripe ' + (group ? 'ochre' : v.method === 'LOM' ? 'cobalt' : 'mint')}
                    />
                    <div>
                      <b>{group ? 'Kleingruppe' : p.name}</b>
                      <small>
                        {group ? v.people.length + ' Personen' : 'Einzeltermin'} · {v.minutes} Min.
                      </small>
                    </div>
                  </button>
                  <button
                    className="visitAction"
                    onClick={() => edit(v)}
                    aria-label={'Termin ' + v.time + ' öffnen'}
                  >
                    <span
                      className={
                        'tag ' + (v.done ? 'mint' : group ? 'ochre' : v.method === 'LOM' ? 'cobalt' : 'mint')
                      }
                    >
                      {v.done ? (
                        <>
                          <Check size={14} />
                          Erledigt
                        </>
                      ) : (
                        v.method
                      )}
                    </span>
                    <ChevronRight size={17} />
                  </button>
                </div>
              )
            })}
          </div>
        )
      })}
      {!week && (
        <button className="add" onClick={() => add(date)}>
          <Plus />
          Termin hinzufügen
        </button>
      )}
    </section>
  )
}
