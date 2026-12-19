# Michelle Hürlimann · Maltherapie

Astro mit Node-Adapter, deutschsprachigen Seiten und dateibasiertem Inline-Editor. Alle Schriften werden lokal geladen. Die Fotografien und das Handzeichen stammen von m-handeln.ch. Die öffentliche Bereitstellung des Quellcodes erteilt keine Lizenz zur Weiterverwendung der Bilder, Texte oder Marken.

## Lokal

Mit Docker Desktop `docker compose up -d --build` starten und http://127.0.0.1:4351/ öffnen. Der lokale Port ist an 127.0.0.1 gebunden. Den ersten Zugang einmalig per Standardeingabe setzen. Mindestens 14 Zeichen verwenden. Ein Passwortwechsel über die Kommandozeile erfordert anschliessend einen Neustart für bereits offene Sitzungen.

```sh
docker compose exec -T atelier node scripts/password.mjs < /pfad/zur/geschuetzten/passwortdatei
```

Für Tests `npm test` oder den Docker-Build verwenden. Der Build führt die Tests auf temporären Daten aus.

## Bearbeiten

Im Seitenfuss das Schloss öffnen. Direkt in den Text klicken oder ein Foto antippen. Nach Bildwahl Beschreibung und Ausschnitt prüfen, übernehmen und speichern. Vor dem Seitenwechsel speichern. Unter „Mehr“ gibt es frühere Stände der ganzen Website, Suchvorschau, Passwortwechsel und Abmeldung. Die Vorschau zeigt den ungespeicherten Entwurf. Ein Anrufwunsch erscheint unter „Rückrufe“. Erledigte Einträge dort löschen. Es gibt keine automatische E-Mail-Benachrichtigung.

## Veröffentlichung

Code in GitHub Desktop auf main committen, dann `sh scripts/deploy.sh` im Projekt ausführen. Das Skript schiebt den Commit zu GitHub. Der VPS holt genau diesen Stand, baut ihn und überprüft den Container. Der SSH-Alias vps wird lokal eingerichtet. Keine Zugangsdaten im Repository ablegen. Auf dem Server immer `docker compose -f compose.yaml -f compose.vps.yaml` verwenden.

Die Prüfadresse sendet noindex. Bei Freigabe der endgültigen Domain Host-Regeln und ORIGIN in compose.vps.yaml anpassen, INDEX_SITE=true setzen und erst danach die Sitemap bei Google einreichen. Alte Pfade erhalten oder mit 301 weiterleiten.

## Daten

Ein einzelner Anwendungscontainer verwendet das persistente Volume inhalte unter /data. Der lokale Git-Verlauf unter /data/website enthält die Änderungen aus dem Inline-Editor und Bilder. Ein Softwareupdate erhält diese Daten. Unveränderte Felder folgen den mitgelieferten Standardtexten. Die letzten 40 Einträge sind über das Menü erreichbar. Rückrufe liegen verschlüsselt getrennt unter /data/anfragen. Den gesamten Datenträger einschliesslich Schlüssel, Passwort-Hash und Git-Verlauf vertraulich behandeln und separat verschlüsselt sichern. Keinesfalls das Volume beim Update löschen. Keine Therapiedaten auf der Website erfassen.

## Praxis im selben Projekt vorführen

Mit dem Schloss anmelden und in der Bearbeitungsleiste „Meine Praxis“ wählen. Der direkte Einstieg über /praxis/ nutzt dieselbe Sitzung. Zurück geht es mit „Zur Webseite“. Die Praxis liest die aktuellen Stundensätze der Angebotsseite. Gespeicherte Website-Änderungen sind öffentlich. Die Rückrufe verweisen auf den bestehenden Posteingang.

Die Praxis ist eine Vorführung mit 25 fiktiven Personen. Nur Beispieldaten verwenden. Änderungen bleiben im sessionStorage des aktuellen Tabs für diese Anmeldung. Unter „Einstellungen“ lassen sie sich zurücksetzen. Kein gemeinsamer Datenbestand zwischen Geräten, kein Archiv und keine produktive Patientenverwaltung.

1. Bei Anna Keller die Bildnotizen öffnen. Über „Übersicht“ zum heutigen Termin zurückkehren.
2. Rechts neben 09:00 auf LOM klicken, Dauer bestätigen und „Termin abschliessen“ wählen. Danach die Musterrechnung erstellen. Für Luca Meier werden offene Sitzungen pro Monat gesammelt.
3. PDF speichern oder einen E-Mail-Entwurf mit PDF als EML herunterladen. Im eigenen Mailprogramm Empfänger und Absender prüfen und manuell versenden. Je nach Programm „Als neu bearbeiten“ wählen oder das PDF selbst anhängen. Der Demo-QR enthält nur Mustertext, keine Zahlungsdaten.
4. Eine Zahlung erfassen und unter „Finanzen“ überprüfen. Die vereinfachte Übersicht zeigt Geldbewegungen und offene Forderungen. Kein Steuerabschluss, Bankabgleich oder automatischer Versand.

Die React-Oberfläche wird nur für die Praxis geladen. Das gemeinsame Docker-Image verwendet den bestehenden Astro-Server. Die Tests laufen im Image mit Node 24.
