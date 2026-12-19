import React, { useState, useRef, useEffect, type ReactNode } from 'react'
import { X, Trash2, Check, ImagePlus } from 'lucide-react'
import {
  at,
  cents,
  id,
  overlaps,
  today,
  lineFor,
  money,
  type Visit,
  type Client,
  type State,
  type Rates,
  type Entry,
} from './model'
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current!.showModal()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="dialogtitle" onCancel={close}>
      <div className="between sticky top-0 bg-white py-5 z-10">
        <h2 id="dialogtitle">{title}</h2>
        <button className="icon" aria-label="Schliessen" onClick={close}>
          <X />
        </button>
      </div>
      <div className="stack pb-6">{children}</div>
    </dialog>
  )
}
export function ClientForm({ person, save }: { person?: Client; save: (p: Client) => void }) {
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const val = (k: string) => String(f.get(k)).trim()
        save({
          id: person?.id || id(),
          name: val('name'),
          phone: val('phone'),
          email: val('email'),
          address: val('address'),
          recipient: val('recipient'),
          cycle: val('cycle') as Client['cycle'],
          rate: cents(val('rate')),
        })
      }}
    >
      <label>
        Vor- und Nachname
        <input name="name" required pattern=".*\S.*" maxLength={65} defaultValue={person?.name} />
      </label>
      <div className="pair">
        <label>
          Telefon
          <input name="phone" type="tel" defaultValue={person?.phone} />
        </label>
        <label>
          E-Mail
          <input name="email" type="email" defaultValue={person?.email} />
        </label>
      </div>
      <label>
        Rechnungsadresse
        <input
          name="address"
          placeholder="Strasse, PLZ und Ort"
          maxLength={95}
          defaultValue={person?.address}
        />
      </label>
      <label>
        Abweichender Rechnungsempfänger
        <input
          name="recipient"
          placeholder="Zum Beispiel ein Elternteil"
          maxLength={65}
          defaultValue={person?.recipient}
        />
      </label>
      <div className="pair">
        <label>
          Abrechnung
          <select name="cycle" defaultValue={person?.cycle}>
            <option value="Einzeln">Pro Sitzung</option>
            <option value="Monatlich">Monatlich</option>
          </select>
        </label>
        <label>
          Einzeltarif in CHF / h
          <input
            name="rate"
            type="number"
            min=".01"
            step=".01"
            max="9999"
            placeholder="Wie auf der Webseite"
            defaultValue={person?.rate ? person.rate / 100 : ''}
          />
        </label>
      </div>
      <small>
        Ein individueller Tarif gilt für noch nicht verrechnete Einzeltermine. Für Gruppen gilt der Tarif pro
        Person.
      </small>
      <button className="primary">
        <Check />
        Kartei speichern
      </button>
    </form>
  )
}
export function VisitForm({
  s,
  rates,
  visit,
  person,
  day,
  save,
  remove,
}: {
  s: State
  rates: Rates
  visit?: Visit
  person: string
  day: string
  save: (v: Visit) => void
  remove: () => void
}) {
  const [v, set] = useState<Visit>(
    () =>
      visit || {
        people: person ? [person] : [],
        method: 'LOM',
        id: id(),
        date: day,
        time: '09:00',
        minutes: 90,
        done: false,
      },
  )
  const [error, warn] = useState('')
  const group = v.people.length > 1
  const people = s.clients.filter((p) => v.people.includes(p.id))
  function apply(done: boolean) {
    if (!v.people.length) return warn('Wähle mindestens eine Person aus.')
    if (at(v) + v.minutes > 1440) return warn('Der Termin endet nach Mitternacht.')
    if (done && v.date > today()) return warn('Dieser Termin liegt noch in der Zukunft.')
    if (overlaps(s.visits, v)) return warn('Zu dieser Zeit gibt es bereits einen Termin.')
    save({ ...v, done })
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        apply((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'done')
      }}
    >
      <label>
        {group ? 'Weitere Person hinzufügen' : 'Klientin oder Klient'}
        <select
          value=""
          onChange={(e) =>
            set({
              ...v,
              people: [...v.people, e.target.value],
              minutes: v.people.length === 1 && v.minutes === 90 ? 120 : v.minutes,
            })
          }
        >
          <option value="" disabled>
            {v.people.length ? 'Weitere Person für Gruppe wählen' : 'Person wählen'}
          </option>
          {s.clients
            .filter((c) => !v.people.includes(c.id))
            .map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
        </select>
      </label>
      {people.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {people.map((c) => (
            <button
              type="button"
              key={c.id}
              className="chip"
              onClick={() => set({ ...v, people: v.people.filter((i) => i !== c.id) })}
            >
              {c.name}
              <X size={14} />
            </button>
          ))}
        </div>
      )}
      <div className="pair">
        <label>
          Datum
          <input required type="date" value={v.date} onChange={(e) => set({ ...v, date: e.target.value })} />
        </label>
        <label>
          Beginn
          <input required type="time" value={v.time} onChange={(e) => set({ ...v, time: e.target.value })} />
        </label>
        <label>
          Dauer in Minuten
          <input
            required
            type="number"
            min={1}
            max={720}
            value={v.minutes || ''}
            onChange={(e) => set({ ...v, minutes: Number(e.target.value) })}
          />
        </label>
        <label>
          Methode
          <select value={v.method} onChange={(e) => set({ ...v, method: e.target.value })}>
            <option>LOM</option>
            <option>POM</option>
            <option>Erstgespräch</option>
            <option>Selbsterfahrung</option>
          </select>
        </label>
      </div>
      {people.length > 0 && (
        <div className="hint">
          <b>
            {money(lineFor(v, people[0], rates).amount)} {group ? 'pro Person' : ''}
          </b>
          <p>
            {group
              ? 'Kleingruppe · ' + money(rates.group) + ' pro Stunde und Person'
              : people[0].cycle === 'Einzeln'
                ? 'Eine Rechnung pro Sitzung'
                : 'Wird in der Monatsrechnung gesammelt'}
          </p>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-2 flex-wrap">
        <button className={visit ? 'outlineBtn' : 'primary'}>Termin speichern</button>
        {visit && (
          <>
            <button className="primary" value="done">
              Termin abschliessen
            </button>
            <button
              type="button"
              className="icon"
              aria-label="Termin löschen"
              onClick={() => {
                if (confirm('Diesen Termin löschen?')) remove()
              }}
            >
              <Trash2 />
            </button>
          </>
        )}
      </div>
    </form>
  )
}
async function photo(file: File) {
  const image = await createImageBitmap(file)
  const factor = Math.min(1, 880 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = image.width * factor
  canvas.height = image.height * factor
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.8)
}
export function NoteForm({
  person,
  save,
  entry,
  remove,
}: {
  person: string
  save: (v: Entry) => void
  entry?: Entry
  remove: () => void
}) {
  const [image, setImage] = useState(entry?.photo || ''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false)
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        const text = String(f.get('text')).trim()
        if (!text && !image) return warn('Ergänze eine Notiz oder ein Bild.')
        save({ id: entry?.id || id(), date: String(f.get('date')), person, text, photo: image })
      }}
    >
      <label>
        Datum
        <input name="date" type="date" required defaultValue={entry?.date || today()} />
      </label>
      <label>
        Notiz
        <textarea name="text" rows={4} defaultValue={entry?.text} placeholder="Was war heute wichtig?" />
      </label>
      {image && (
        <>
          <img className="rounded-xl max-h-80 object-contain" src={image} alt="Bild zur Sitzung" />
          <button type="button" onClick={() => setImage('')}>
            Bild entfernen
          </button>
        </>
      )}
      <label>
        <span className="flex gap-2 items-center">
          <ImagePlus size={18} />
          Beispielbild auswählen
        </span>
        <input
          type="file"
          accept="image/jpeg,image/webp,image/png"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            if (file.size > 15000000) return warn('Bitte wähle ein kleineres Bild (max. 15 MB).')
            wait(true)
            warn('')
            try {
              setImage(await photo(file))
            } catch {
              warn('Das Bild konnte nicht geöffnet werden.')
            } finally {
              wait(false)
            }
          }}
        />
      </label>
      <small>Nur Testdaten verwenden. Das Bild bleibt in diesem Browsertab.</small>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="primary">
        Eintrag speichern
      </button>
      {entry && (
        <button
          type="button"
          onClick={() => {
            if (confirm('Eintrag löschen?')) remove()
          }}
        >
          Eintrag löschen
        </button>
      )}
    </form>
  )
}
