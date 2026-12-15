# MiniHA

**Hilfsprogramm, um dein Home-Assistant-Dashboard am Linux-Desktop so zu sehen, wie es auf einem Smartphone aussieht.**
*A small helper that shows your Home Assistant dashboard on the Linux desktop the way it looks on a smartphone.*

Version: **1.3a** · Lizenz: **MIT** (komplett Open Source)

## Wozu?
Wer Dashboards in Home Assistant baut, will wissen, wie sie auf dem Handy wirken. MiniHA öffnet dein Dashboard dafür in einem rahmenlosen Fenster mit Smartphone-Proportionen direkt neben dem Editor im Browser. Änderungen siehst du nach einem Neuladen sofort in der Handy-Ansicht, ganz ohne Handy in der Hand.

MiniHA ist **nur eine Hilfe zur Ansicht** und **kein Ersatz für die offizielle Home-Assistant-App**: keine Benachrichtigungen, keine Sensoren vom Gerät, kein Standort. Es zeigt dieselbe Weboberfläche, die du auch im Browser hast, nur im Handy-Format.

> MiniHA ist ein unabhängiges Community-Projekt und steht in keiner Verbindung zu Home Assistant oder Nabu Casa.

## Funktionen
- **Smartphone-Format:** Seitenverhältnis 9 : 19,5, Startgröße 390 × 845, beim Vergrößern bleibt das Verhältnis erhalten
- **Rahmenlos mit abgerundeten Ecken**, angedeutetes Handygehäuse mit Statusleiste (Uhrzeit) und Home-Balken
- **Einstellungen:** Home-Assistant-Adresse mit Verbindungstest, optionales Start-Dashboard, Zoom, immer im Vordergrund, selbstsignierte Zertifikate (optional, nur für die eingestellte Adresse)
- **Login bleibt gespeichert.** Du meldest dich in der normalen Anmeldemaske von Home Assistant an. MiniHA speichert kein Passwort.
- Links zu anderen Seiten öffnen sich im normalen Browser
- Fenstergröße wird gespeichert

## Download
Unter [**Releases**](../../releases/latest):
- `MiniHA-1.3a-x86_64.AppImage`: zum direkten Starten
- `miniHA-1.3a-source.tar.gz`: der Quellcode
- `MiniHA-1.3a-win-x64_test.exe`: Windows-Testversion (siehe unten)

```sh
chmod +x MiniHA-1.3a-x86_64.AppImage
./MiniHA-1.3a-x86_64.AppImage
```
Beim ersten Start fragt MiniHA nach der Adresse deines Home Assistant, z. B. `http://homeassistant.local:8123` oder `http://192.168.1.10:8123`.

### Windows (x64) – Testversion
`MiniHA-1.3a-win-x64_test.exe` ist eine portable Einzeldatei ohne Installation für Windows 10 und 11. Beim Start entpackt sie sich kurz in einen temporären Ordner.
Einstellungen liegen in `%APPDATA%\MiniHA\config.json`. „Immer im Vordergrund“ funktioniert unter Windows direkt.
**Noch nicht auf echtem Windows getestet** (nur unter Wine), daher der Zusatz `_test`. Windows SmartScreen kann beim ersten Start warnen, weil die Datei nicht signiert ist.

## Bedienung
| Aktion | So geht's |
|---|---|
| Fenster verschieben | an der Statusleiste oben oder am unteren Rand ziehen |
| Größe ändern | Griff unten rechts ziehen (Seitenverhältnis bleibt) |
| Start-Dashboard | auf den Home-Balken unten klicken |
| Neu laden | ⟳ oder `Strg+R` / `F5` |
| Immer im Vordergrund | 📌 oder `Strg+T` |
| Einstellungen | ⚙ oder `Strg+,` |
| Zoom | `Strg +` / `Strg -` / `Strg 0` |
| Beenden | ✕ oder `Strg+Q` |

## Hinweise
- **Wayland:** MiniHA läuft nativ unter Wayland. „Immer im Vordergrund“ funktioniert unter **KDE Plasma** automatisch über KWin. Unter anderen Wayland-Desktops erlaubt das Protokoll Apps nicht, sich selbst in den Vordergrund zu setzen. Dort hilft die Fensterregel des Desktops oder der Start mit `--x11` (XWayland).
- **Ubuntu 24.04+ / AppArmor:** Startet das AppImage nicht und meldet einen Sandbox-Fehler, hilft `--no-sandbox`.
- Einstellungen liegen in `~/.config/MiniHA/config.json`.

## Selbst bauen
Benötigt Node.js 20 oder neuer.
```sh
npm install
npm start          # Entwicklungsmodus
npm run dist       # AppImage -> dist/
npm run dist:win   # Windows-EXE (portable) -> dist/
```

## Lizenz
MIT, siehe [LICENSE](LICENSE).
