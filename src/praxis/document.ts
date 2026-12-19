import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { display, money, total, type Bill } from './model'

export function download(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
function base64(bytes: Uint8Array) {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return (
    btoa(s)
      .match(/.{1,76}/g)
      ?.join('\r\n') || ''
  )
}
// A draft only. The mail client supplies the sender and the user chooses the recipient.
export function mail(bill: Bill, bytes: Uint8Array, body: string, to: string) {
  const boundary = 'atelier-' + crypto.randomUUID()
  const parts = [
    'X-Unsent: 1',
    'To: ' + to.replace(/[\r\n]/g, ''),
    'Subject: Musterrechnung ' + bill.id,
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="' + boundary + '"',
    '',
    '--' + boundary,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64(new TextEncoder().encode(body)),
    '--' + boundary,
    'Content-Type: application/pdf',
    'Content-Disposition: attachment; filename="' + bill.id + '.pdf"',
    'Content-Transfer-Encoding: base64',
    '',
    base64(bytes),
    '--' + boundary + '--',
    '',
  ]
  download(new Blob([parts.join('\r\n')], { type: 'message/rfc822' }), bill.id + '.eml')
}
export async function invoice(b: Bill, address: string, qr: string) {
  const doc = await PDFDocument.create()
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const logo = await doc.embedPng(qr)
  const blue = rgb(0.11, 0.24, 0.58),
    ink = rgb(0.12, 0.16, 0.23)
  let page = doc.addPage([595.28, 841.89])
  const text = (label: string, x: number, y: number, size = 11, strong = false, color = ink, limit = 480) => {
    const font = strong ? bold : regular
    const safe = Array.from(label.replace(/[\r\n\t]/g, ' '), (ch) =>
      font.getCharacterSet().includes(ch.codePointAt(0)!) ? ch : '?',
    ).join('')
    const fit = Math.min(size, limit / Math.max(1, font.widthOfTextAtSize(safe, 1)))
    page.drawText(safe, { x, y: 842 - y, size: fit, font, color })
  }
  const rule = (y: number, x = 40, x2 = 555) =>
    page.drawLine({
      start: { x, y: 842 - y },
      end: { x: x2, y: 842 - y },
      color: rgb(0.77, 0.79, 0.83),
      thickness: 0.7,
    })
  const n = Math.ceil(b.lines.length / 11)
  for (let i = 0; i < n; i++) {
    if (i) page = doc.addPage([595.28, 841.89])
    text('Michelle Hürlimann', 40, 56, 21, true, blue)
    text('Maltherapie   /   ' + address, 40, 76, 10, false, ink, 300)
    text('MUSTER  /  NICHT ZAHLBAR', 398, 52, 10, true, blue)
    text(b.recipient, 330, 127, 12, true, ink, 220)
    text(b.address, 330, 146, 11, false, ink, 220)
    text('Rechnung ' + b.id, 40, 196, 18, true)
    text('Datum  ' + display(b.date) + '     Zahlungsfrist  ' + display(b.due), 40, 218)
    text('Seite ' + (i + 1) + ' / ' + n, 490, 218, 10)
    rule(236)
    for (const [j, t] of ['Datum', 'Leistung', 'Min.', 'CHF / Std.', 'CHF'].entries())
      text(t, [40, 138, 316, 378, 490][j], 255, 10, true)
    let y = 280
    for (const l of b.lines.slice(i * 11, i * 11 + 11)) {
      for (const [j, t] of [
        display(l.date),
        l.group ? 'Kleingruppe' : 'Einzeltermin',
        String(l.minutes),
        (l.rate / 100).toFixed(2),
        (l.amount / 100).toFixed(2),
      ].entries())
        text(t, [40, 138, 316, 378, 490][j], y)
      y += 20
    }
    if (i < n - 1) continue
    rule(y)
    text('Gesamtbetrag', 40, y + 23, 14, true, blue)
    text(money(total(b)), 432, y + 23, 14, true, blue, 120)
    if (b.tax)
      text(
        'Darin enthaltene MWST (' + b.tax + ' %)   ' + money(Math.round((total(b) * b.tax) / (100 + b.tax))),
        40,
        y + 44,
      )
    rule(543, 0, 595)
    page.drawLine({ start: { x: 176, y: 0 }, end: { x: 176, y: 299 }, thickness: 0.6 })
    text('Empfangsschein', 14, 572, 12, true)
    text('Zahlteil', 191, 572, 12, true)
    for (const [x, y, width] of [
      [14, 599, 150],
      [346, 573, 234],
    ]) {
      text('Konto / Zahlbar an', x, y, 9, true)
      text('DEMO – kein Zahlungskonto', x, y + 14, 10)
      text('Michelle Hürlimann', x, y + 28, 10)
      text(address, x, y + 42, 10, false, ink, width)
      text('Zahlbar durch', x, y + 71, 9, true)
      text(b.recipient, x, y + 86, 10, false, ink, width)
      text(b.address, x, y + 100, 10, false, ink, width)
    }
    page.drawImage(logo, { x: 191, y: 117, width: 130, height: 130 })
    for (const x of [14, 191]) {
      text('Währung', x, 752, 9, true)
      text('Betrag', x + 55, 752, 9, true)
      text('CHF', x, 769, 10)
      text((total(b) / 100).toFixed(2), x + 55, 769, 10)
    }
    text('Muster – keine Zahlung möglich', 346, 734, 11, true, blue)
    text('Rechnung ' + b.id, 346, 757)
  }
  return doc.save()
}
