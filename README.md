# MiniHA

**Dein Home-Assistant-Dashboard als rahmenloses Fenster im Smartphone-Format, als ein einzelnes AppImage für Linux.**
*Your Home Assistant dashboard in a borderless, phone-sized desktop window, shipped as a single Linux AppImage.*

Version: **0.1.0** · Lizenz: **MIT** (komplett Open Source)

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
- `MiniHA-0.1.0-x86_64.AppImage`: zum direkten Starten
- `miniHA-0.1.0-source.tar.gz`: der Quellcode

```sh
chmod +x MiniHA-0.1.0-x86_64.AppImage
./MiniHA-0.1.0-x86_64.AppImage
```
Beim ersten Start fragt MiniHA nach der Adresse deines Home Assistant, z. B. `http://homeassistant.local:8123` oder `http://192.168.1.10:8123`.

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
```

## Lizenz
MIT, siehe [LICENSE](LICENSE).
