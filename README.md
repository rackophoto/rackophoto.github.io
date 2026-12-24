# RACKOPHOTO: návod

Web: https://rackophoto.sk
Úpravy: https://app.pagescms.org (prihlásenie cez GitHub, potom vyber `rackophoto.github.io`)

Po každom uložení sa web sám prerobí, zvyčajne do pár minút. Priebeh vidíš na GitHube v záložke **Actions**: zelená = hotovo, červená = niečo sa nepodarilo a na webe ostala predošlá verzia.

## Pridať interpreta
1. Vľavo klikni na **Série (interpreti)** a pridaj nový záznam.
2. Vyplň **Meno**, **Akciu a miesto** a **Dátum**.
3. **Poradie:** série majú čísla 10, 20, 30. Číslo 25 ju vloží medzi druhú a tretiu.
4. Do **Všetky fotky v sérii** nahraj fotky, môžeš viac naraz.
5. Vo **Fotky na úvodnej stránke** vyber 1 až 3. Z prvej vznikne farebné svetlo za menom, preto vyber farebnú.
6. Ulož. Animácia, farby, galéria a údaje z foťáka sa doplnia samy.

## Upraviť, skryť, vymazať
- **Zmena:** otvor sériu, uprav a ulož.
- **Skryť:** vypni **Zobraziť na webe**. Nič sa nevymaže.
- **Vymazať:** vymaž záznam série. Fotky ostanú v časti **Media**, odtiaľ ich vymažeš zvlášť.
- **Texty, e-mail, Instagram:** časť **Texty a kontakt**.

## Fotky
- JPG s dlhšou stranou okolo 2500 px. Nenahrávaj RAW ani plné rozlíšenie.
- Repozitár je verejný, nahraté súbory si teda môže ktokoľvek stiahnuť.
- Celý web môže mať najviac 1 GB.

## Keď sa niečo pokazí
Každé uloženie je v histórii (**Commits**), nič sa nestratí. Pôvodný web je vo vetve `stara-verzia`.

## Pre programátora
`src/index.html` vzhľad a animácie, `scripts/build.mjs` zostavenie, `content/` obsah, `media/` fotky, `.pages.yml` formuláre. Lokálne: `npm install && npm run build && npm run serve`.

## Doména
`rackophoto.sk` je kúpená vo WEDOS (treba ju každý rok predĺžiť). DNS záznamy: štyri A na `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` a CNAME `www` na `rackophoto.github.io`. Doména je zadaná v GitHube v **Settings > Pages**.
