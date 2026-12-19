import React, { useState, useRef } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Download, Mail } from 'lucide-react'
import { type Bill, total, money, display } from './model'
export default function DocumentPanel({ b, address }: { b: Bill; address: string }) {
  const [draft, setDraft] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  async function make(form?: FormData) {
    setBusy(true)
    setError('')
    try {
      const { invoice, download, mail } = await import('./document')
      const bytes = await invoice(b, address, canvas.current!.toDataURL())
      if (form) mail(b, bytes, String(form.get('body')), String(form.get('to')))
      else download(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), b.id + '.pdf')
    } catch {
      setError('Die Datei konnte nicht erstellt werden. Bitte versuche es erneut.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <div className="slip">
        <QRCodeCanvas
          ref={canvas}
          value={'DEMO / ' + b.id + ' / ' + money(total(b)) + ' / Keine Zahlung möglich'}
          size={400}
          level="M"
          marginSize={4}
        />
        <div>
          <b>QR-Vorschau · Muster</b>
          <p>Kein Zahlungskonto verbunden. Der Code löst keine Zahlung aus.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="outlineBtn" disabled={busy} onClick={() => make()}>
          <Download />
          PDF speichern
        </button>
        <button className="outlineBtn" onClick={() => setDraft(!draft)}>
          <Mail />
          E-Mail vorbereiten
        </button>
      </div>
      {draft && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            make(new FormData(e.currentTarget))
          }}
        >
          <label>
            Empfänger für den Test
            <input
              type="email"
              name="to"
              placeholder="Im Mailprogramm eintragen"
              defaultValue={b.email.endsWith('.invalid') ? '' : b.email}
            />
          </label>
          <label>
            Nachricht
            <textarea
              name="body"
              rows={5}
              defaultValue={
                'Guten Tag\n\nAnbei die Musterrechnung ' +
                b.id +
                ' vom ' +
                display(b.date) +
                '. Bitte nicht bezahlen.\n\nHerzliche Grüsse\nMichelle Hürlimann'
              }
            />
          </label>
          <small>
            Öffne die EML-Datei in deinem Mailprogramm und wähle dein Absenderkonto. Falls sie als Nachricht
            geöffnet wird, wähle „Als neu bearbeiten“ oder hänge das PDF selbst an. Kein automatischer
            Versand.
          </small>
          <button className="primary" disabled={busy}>
            Entwurf mit PDF herunterladen
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
