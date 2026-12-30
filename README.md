# RACKOPHOTO: návod

Web: https://rackophoto.sk
Úpravy: https://app.pagescms.org (prihlásenie cez GitHub, potom vyber `rackophoto.github.io`)

Po každom uložení sa web sám prerobí, zvyčajne do pár minút. Priebeh vidíš na GitHube v záložke **Actions**: zelená = hotovo, červená = niečo sa nepodarilo a na webe ostala predošlá verzia.

## Ako je to usporiadané
- **Akcie:** sem nahrávaš fotky, ku každému interpretovi zvlášť.
- **Interpreti:** zoznam mien. Fotky sa k nim doplnia samé z akcií, nikdy ich nenahrávaš dvakrát.

## Pridať akciu
1. V časti **Akcie** pridaj nový záznam a vyplň **Názov**, **Miesto** a **Dátum**. **Posledný deň** vyplň len pri viacdňovej akcii.
2. V **Interpreti na akcii a ich fotky** pridaj položku, vyber interpreta a nahraj jeho fotky. Zopakuj pre každého.
3. Ak interpret v zozname ešte nie je, napíš jeho meno do **Nový interpret**. Po uložení sa sám vytvorí aj v časti **Interpreti**.
4. Do **Atmosféra** daj fotky bez konkrétneho interpreta: publikum, pódium, zákulisie.
5. **Titulné fotky** môžeš nechať prázdne, vyberú sa samé.
6. **Poradie:** akcie majú čísla 10, 20, 30. Číslo 15 ju vloží medzi prvú a druhú.
7. Ulož. Animácia, záložky, farby aj údaje z foťáka sa doplnia samy.

Akcia aj interpret sa na webe ukážu, až keď majú aspoň jednu fotku.

## Začať interpretom
Fotky môžeš nahrať aj najprv k interpretovi, do **Fotky bez akcie**. Keď ho potom pridáš k akcii a jeho fotky tam necháš prázdne, presunú sa k nej samé. Nikdy ich nenahrávaš dvakrát.

## Vybrať titulné fotky
Sú to veľké fotky, ktoré idú na hlavnej stránke pri scrollovaní po názve akcie alebo mene interpreta.
1. Otvor akciu (alebo interpreta) a nájdi **Titulné fotky**. Vidíš tam tie, ktoré sú na webe teraz.
2. Klikni na **Select** a otvor priečinok akcie, napríklad `vibe-festival-2026`. Sú v ňom všetky jej fotky.
3. Klikaním fotky označíš alebo odznačíš, najviac 5. Potvrď tlačidlom **Select**.
4. Poradie zmeníš potiahnutím, jednu odstrániš košom. Prvá dáva farbu svetlu za názvom.
5. Ulož.

Nové fotky sa po uložení akcie samé zaradia do jej priečinka, trvá to pár minút. Dovtedy ich pri výbere nájdeš hneď na začiatku, mimo priečinkov.

## Upraviť, skryť, vymazať
- **Zmena:** otvor záznam, uprav a ulož.
- **Skryť:** vypni **Zobraziť na webe**. Skrytá akcia zmizne aj s fotkami, skrytý interpret zmizne aj z akcií. Nič sa nevymaže.
- **Vymazať:** vymaž záznam. Fotky ostanú v časti **Media**, odtiaľ ich vymažeš zvlášť. Keď vymažeš interpreta, ktorý je pri nejakej akcii, jeho fotky sa presunú do Atmosféry.
- **Čo sa ukáže ako prvé** (akcie alebo interpreti), **texty, e-mail, Instagram:** časť **Texty a kontakt**.

## Portfólio pre organizátorov
Vlastná stránka **rackophoto.sk/portfolio**. V menu nie je, odkaz pošli komu chceš. Upravuješ ju v časti **Portfólio pre organizátorov**: vyberieš akcie, ich poradie a fotky.

## Správy z kolóniek
Kolónky v Kontakte aj v portfóliu posiela na racko.photo@gmail.com tvoj vlastný Google skript **RACKOPHOTO správy zo stránky** (nájdeš ho na script.google.com, keď si prihlásený cez racko.photo@gmail.com). Jeho kópia je v `google/spravy.gs`. Adresa skriptu je v **Texty a kontakt**, pole **Adresa na správy z kolóniek**. Zadarmo pošle 100 mailov denne a najviac 20 správ za hodinu, aby ťa nikto nezahltil. Skript nemaž, inak správy prestanú chodiť.

## Recap roka
Samostatná časť webu pred „O mne“ s tlačidlom v menu. Je v časti **Recap roka**, každý rok má vlastný záznam.
- **Vypnúť a zapnúť:** prepínač **Zapnutý**. Vypnutím sa nič nevymaže.
- **Na čas:** **Ukázať od** a **Posledný deň na webe**. Po tomto dni sa skryje sám.
- **Nový rok:** pridaj záznam, napíš **Rok** a pridaj **Zastávky**. Jedna zastávka = jedna obrazovka: fotka, veľký nápis, dátum, štítok, text a malý polaroid. Povinná je len fotka a dátum.
- **Náhľad vypnutého recapu:** `rackophoto.sk/?recap=2027` (daj tam svoj rok). Funguje aj na staršie roky.
- Keď je zapnutých viac rokov, na webe je len ten najnovší.
- **Postava pred nápisom:** interpret sa z fotky vystrihne sám a nápis bude za ním. Prvé uloženie trvá o pár minút dlhšie.
- Veľké slovo, štítok na konci a texty polaroidov môžeš nechať prázdne, doplnia sa samy.

## Odkazy na poslanie
- `rackophoto.sk/#akcie` zoznam akcií
- `rackophoto.sk/#interpreti` zoznam interpretov
- `rackophoto.sk/#recap` recap roka, kým je zapnutý
- `rackophoto.sk/#akcia-vibe-festival` konkrétna akcia, rovnako `#interpret-raphael`

## Fotky
- JPG s dlhšou stranou okolo 2500 px. Nenahrávaj RAW ani plné rozlíšenie.
- Repozitár je verejný, nahraté súbory si teda môže ktokoľvek stiahnuť.
- Celý web môže mať najviac 1 GB.

## Keď sa niečo pokazí
Každé uloženie je v histórii (**Commits**), nič sa nestratí. Pôvodný web je vo vetve `stara-verzia`.

## Pre programátora
`src/index.html` vzhľad a animácie, `scripts/build.mjs` zostavenie, `scripts/recap.mjs` recap, `scripts/vyrez.py` výrezy postáv, `content/` obsah, `media/` fotky, `.pages.yml` formuláre. Lokálne: `npm install && npm run build && npm run serve`.

## Doména
`rackophoto.sk` je kúpená vo WEDOS (treba ju každý rok predĺžiť). DNS záznamy: štyri A na `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` a CNAME `www` na `rackophoto.github.io`. Doména je zadaná v GitHube v **Settings > Pages**.
