# Ad-Darain الدارين

Koran zum Lernen auf Deutsch, Arabisch und Englisch, kostenlos und für jeden frei erreichbar.

Kostenlose App rund um Quran, Gebet und Lernen — Deutsch, Arabisch und Englisch, auch offline.

الدال على الخير كفاعله

Ad-Darain soll kostenlos und für jeden frei erreichbar bleiben: keine Paywall,
keine Mitgliedschaft, kein Verkaufsfunnel.

## Was ist Ad-Darain? · ما هو الدارين؟ · What is Ad-Darain?

**Deutsch:** Ad-Darain ist eine kostenlose App zum Koranlernen auf Deutsch, Arabisch und Englisch, mit Gebetszeiten, Rezitation und Übersetzung. Sie ist eine Sadaqa, frei für jeden, ohne Werbung, ohne Tracking und ohne Paywall. Bitte gern weitergeben: https://addarain.intrasaar.de/

**العربية:** الدارين تطبيق مجاني لتعلّم القرآن بالألمانية والعربية والإنجليزية، مع مواقيت الصلاة والتلاوة والترجمة. وهو صدقة، متاح للجميع مجانًا، بلا إعلانات وبلا تتبع وبلا جدار دفع. شاركوه من فضلكم: https://addarain.intrasaar.de/

**English:** Ad-Darain is a free Quran learning app in German, Arabic and English, with prayer times, recitation and translation. It is offered as Sadaqa, free for everyone, with no ads, no tracking and no paywall. Please feel free to share it: https://addarain.intrasaar.de/

## Inhalt

- Quran lesen (Deutsch/Arabisch/Englisch; englische Übersetzung: M. M. Pickthall (1930), über Tanzil, tanzil.net, nicht-kommerzielle Nutzung)
- Gebetszeiten (offline berechnet, klar als berechnet beschriftet; keine Moschee-/Iqama-Zeiten)
- Voralarm vor dem Gebet (Minuten einstellbar) und Hijri-Monatskalender (berechnet)
- Qibla
- Adhkar
- Wudu und Salah lernen, mit echten Audiodateien (Deutsch/Arabisch)

## Diese Version

Stand: **3.0.11** (Android-Anzeige, Code 70), PWA v63 (2026-12-30). Update-Prüfung liest GitHub (raw `update.json`) als erste Quelle, intrasaar.de bleibt Rückfall; höchste Version gewinnt. Arabischer Korantext in Uthmani-Schrift wie im gedruckten Mushaf (Tanzil, CC BY 3.0). Arabischer Tafsir (Quran Foundation) nur in der arabischen Version direkt unter jeder Ayah wie die Übersetzung, ohne Extra-Balken; in Deutsch und Englisch kein arabischer Tafsir. Vier Muezzin-Stimmen zur Auswahl plus Piepton, mit Hörprobe. APK durch Audio-Optimierung auf 32,9 MB gedrückt. Update-Prüfung repariert: Prüfung beim Kaltstart und bei Rückkehr aus dem Hintergrund, ohne Cache-Blockade, mit Knopf „Nach Updates suchen“ in den Optionen und ehrlichem Ergebnis. Phase 1: Waldgrün #1E5B2E + Bronze #B7791F + Beige statt Lila, Voralarm (Minuten vor dem Gebet), Hijri-Monatskalender, Gebetszeiten klar als berechnet beschriftet (DE/AR/EN). Hijri-Kalender-Legende in App und PWA eindeutig getrennt: orange Freitage (Jumuʿa), grün heute. Die interne PWA-Build-Nummer dient nur Cache und Update-Erkennung und ist keine Nutzer-Version. `update.json` im Repository-Root beschreibt
Version und Update-Quelle; zukünftige Updates werden aus GitHub bezogen
(https://github.com/ad-darain/ad-darain), kostenlos als Sadaqa.

Statische PWA-Version für GitHub Pages / Spiegel-Hosting.
Sie läuft ohne eigenen Server, ohne Datenbank und ohne Login.

Lokal testen:

```bash
python3 -m http.server 8000
# dann http://localhost:8000/ öffnen
```

## Hinweise

- Server-Push (Gebetszeit-Benachrichtigungen über einen eigenen Server)
  ist in dieser statischen Spiegel-Version nicht enthalten.
  Die Kernfunktionen laufen offline im Browser.
- Kontakt: addarain@chaaban.eu
- Hauptseite: https://addarain.intrasaar.de/

## Lizenz

Der eigene Programmcode steht unter der MIT-Lizenz (siehe `LICENSE`).
Nicht unter MIT stehen fremde Inhalte mit eigenen Rechten, insbesondere
arabischer Korantext (Tanzil, Uthmani-Schrift, CC BY 3.0), Koran-Übersetzungen (Abu Rida Deutsch, Pickthall Englisch über Tanzil,
nicht-kommerzielle Nutzung), Koran-Audio und arabischer Tafsir (التفسير الميسر): Quran Foundation
(quran.com), nur Streaming bzw. privater Offline-Speicher auf
Nutzerwunsch (Tafsir-Cache höchstens 7 Tage), keine
Weiterverbreitung, sowie Schriften. Wudu-/Salah-Audiodateien sind
eigene Aufnahmen des Projekts, Adhan-Stimmen: Aaqib Azeez und Adam-synagda CC0 1.0, Mekka (Seyfula Islam) und Medina (ejaz215) CC BY 3.0, Wikimedia Commons. Für diese
Inhalte gelten die Bedingungen der jeweiligen Rechteinhaber.

---

# الدارين

تطبيق مجاني حول القرآن والصلاة والتعلّم — بالألمانية والعربية والإنجليزية، ويعمل أيضًا دون اتصال.

يبقى الدارين مجانيًا ومتاحًا للجميع: دون دفع ودون عضوية.

للتواصل: addarain@chaaban.eu


## Rezitatoren (PWA)

Ganze Suren können in der PWA mit mehreren Rezitatoren gestreamt und auf ausdrücklichen Nutzer-Wunsch für Offline-Hören in den privaten App-Speicher geladen werden. Das Ayah-Audio im Leser und Merken folgt dem gewählten Rezitator; für Rezitatoren ohne Ayah-Audio steht darunter bewusst kein fremdes Original-Audio. Quelle: Quran Foundation (quran.com) und der jeweils gewählte Rezitator. Audio-Dateien werden nicht auf dem eigenen Server gehostet, nicht in das Repository aufgenommen und nicht zum Export angeboten.

## Tafsir (arabisch)

An jeder Ayah im Leser lädt der Knopf „التفسير / Tafsir“ den arabischen
Tafsir al-Muyassar (التفسير الميسر) von Quran Foundation (quran.com,
API-ID 16) nur für diese Ayah. Der Text wird nicht mitgeliefert, nicht
auf dem eigenen Server gehostet und nicht weiterverbreitet; der private
Cache auf dem Gerät verfällt nach höchstens 7 Tagen. In der arabischen
Version ersetzt der Tafsir die Übersetzungszeile – dort erscheint keine
deutsche Übersetzung.
