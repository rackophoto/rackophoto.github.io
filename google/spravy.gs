/* RACKOPHOTO: správy z kolóniek na stránke. Beží v tvojom Google účte a posiela ti ich na tvoj Gmail. */
var KAM = 'racko.photo@gmail.com';
var SVETLO = { 'Koncert': 'koncert', 'Festival': 'festival', 'Tour': 'tour', 'Niečo iné': 'ine' };

function doPost(e) {
  var zamok = LockService.getScriptLock();
  try {
    zamok.waitLock(10000);
    var d = JSON.parse(e.postData.contents), t = function (x, n) { return String(x == null ? '' : x).trim().slice(0, n); };
    var s = { meno: t(d.meno, 80).replace(/\s+/g, ' '), kontakt: t(d.kontakt, 120).replace(/\s+/g, ' '), typ: SVETLO[d.typ] ? d.typ : 'Niečo iné', text: t(d.text, 3000), odkial: d.odkial === 'portfolio' ? 'z portfólia' : 'z hlavnej stránky' };
    if (d._honey) return odpoved(true);
    if (!s.meno || !s.text || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(s.kontakt)) return odpoved(false, 'Chýbajú údaje');
    /* ochrana pred zahltením: najviac 20 správ za hodinu */
    var c = CacheService.getScriptCache(), h = 'h' + Math.floor(Date.now() / 3600000), n = Number(c.get(h) || 0);
    if (n >= 20) return odpoved(false, 'Priveľa správ');
    c.put(h, String(n + 1), 3700);
    var m = { to: KAM, name: 'RACKOPHOTO', subject: s.meno + ' chystá ' + s.typ.toLowerCase(), replyTo: s.kontakt, body: obycajny(s), htmlBody: vzhlad(s, kedy()) };
    MailApp.sendEmail(m);
    return odpoved(true);
  } catch (x) {
    console.error(x);
    return odpoved(false, 'Chyba');
  } finally { zamok.releaseLock(); }
}

/* spusti raz ručne: povolí odosielanie a pošle ti skúšobný mail */
function skuska() {
  var s = { meno: 'Martin Kováč', kontakt: 'martin@priklad.sk', typ: 'Festival', text: 'Toto je len skúška, takto budú vyzerať správy zo stránky.', odkial: 'z portfólia' };
  MailApp.sendEmail({ to: KAM, name: 'RACKOPHOTO', subject: 'Skúška: ' + s.meno + ' chystá ' + s.typ.toLowerCase(), body: obycajny(s), htmlBody: vzhlad(s, kedy()) });
}

function odpoved(ok, preco) { return ContentService.createTextOutput(JSON.stringify({ success: ok, message: preco || '' })).setMimeType(ContentService.MimeType.JSON); }
function kedy() { return Utilities.formatDate(new Date(), 'Europe/Bratislava', "d. M. yyyy 'o' H:mm"); }
function esc(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function obycajny(s) { return s.meno + ' chystá ' + s.typ.toLowerCase() + '\n\n' + s.text + '\n\nE-mail: ' + s.kontakt + '\nPoslané ' + s.odkial + ' rackophoto.sk'; }

/* farba, tlačidlo a RACKOPHOTO sú obrázky zo stránky, lebo tmavý režim Gmailu v mobile farby zahadzuje a mení */
function vzhlad(s, cas) {
  var f = "font-family:Roboto,Helvetica,Arial,sans-serif;", o = 'https://rackophoto.sk/mail/';
  var odkaz = esc('mailto:' + encodeURIComponent(s.kontakt).replace('%40', '@') + '?subject=' + encodeURIComponent('Fotenie, ' + s.typ.toLowerCase()));
  return '<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head>' +
    '<body style="margin:0;padding:0;background:#000000">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="background-color:#000000"><tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px"><tr><td style="padding:30px 28px 0">' +
    '<a href="https://rackophoto.sk/" style="text-decoration:none"><img src="' + o + 'rackophoto.png" width="124" height="24" alt="RACKOPHOTO" border="0" style="display:block;color:#f3f1ec"></a>' +
    '<h1 style="margin:42px 0 0;' + f + 'font-size:40px;line-height:1.08;font-weight:600;letter-spacing:-1px;color:#f3f1ec">' + esc(s.meno) + '<br>chystá ' + esc(s.typ.toLowerCase()) + '</h1>' +
    '<p style="margin:26px 0 0;' + f + 'font-size:19px;line-height:1.5;color:#f3f1ec">' + esc(s.text).replace(/\r?\n/g, '<br>') + '</p>' +
    '</td></tr></table></td></tr>' +
    /* farba leží za tlačidlom a kontaktom: obrázok je v obale bez výšky, takže text ide cez neho */
    '<tr><td align="center" valign="top" height="286" style="height:286px;padding:0;vertical-align:top">' +
    '<div style="max-height:0;overflow:visible;line-height:0;font-size:0"><img src="' + o + SVETLO[s.typ] + '-2.jpg" width="100%" height="286" alt="" border="0" style="display:block;width:100%;height:286px"></div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px"><tr><td style="padding:38px 28px 0">' +
    '<p style="margin:0;line-height:0"><a href="' + odkaz + '" style="' + f + 'font-size:18px;color:#f3f1ec"><img src="' + o + 'odpovedat.png" width="161" height="54" alt="Odpovedať" border="0" style="display:block"></a></p>' +
    '<p style="margin:14px 0 0;' + f + 'font-size:18px;line-height:1.4;color:#f3f1ec"><a href="' + odkaz + '" style="color:#f3f1ec;text-decoration:underline">' + esc(s.kontakt) + '</a></p>' +
    '<p style="margin:38px 0 0;' + f + 'font-size:14px;line-height:1.5;color:#e8e6e1">Poslané ' + s.odkial + ' <a href="https://rackophoto.sk/" style="color:#e8e6e1;text-decoration:none">rackophoto.sk</a><br>' + cas + '</p>' +
    '</td></tr></table></td></tr>' +
    '</table></body></html>';
}
