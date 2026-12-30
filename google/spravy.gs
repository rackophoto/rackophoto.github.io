/* RACKOPHOTO: správy z kolóniek na stránke. Beží v tvojom Google účte a posiela ti ich na tvoj Gmail. */
var KAM = 'racko.photo@gmail.com';
var FARBY = { 'Koncert': '#5c0f45', 'Festival': '#0d4a5e', 'Tour': '#2a1d73', 'Niečo iné': '#6b1d10' };

function doPost(e) {
  var zamok = LockService.getScriptLock();
  try {
    zamok.waitLock(10000);
    var d = JSON.parse(e.postData.contents), t = function (x, n) { return String(x == null ? '' : x).trim().slice(0, n); };
    var s = { meno: t(d.meno, 80).replace(/\s+/g, ' '), kontakt: t(d.kontakt, 120).replace(/\s+/g, ' '), typ: FARBY[d.typ] ? d.typ : 'Niečo iné', text: t(d.text, 3000), odkial: d.odkial === 'portfolio' ? 'z portfólia' : 'z hlavnej stránky' };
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

function vzhlad(s, cas) {
  var f = "font-family:Jost,'Century Gothic',Futura,'Avenir Next',Helvetica,Arial,sans-serif;", k = FARBY[s.typ];
  var odkaz = 'mailto:' + encodeURIComponent(s.kontakt).replace('%40', '@') + '?subject=' + encodeURIComponent('Fotenie, ' + s.typ.toLowerCase());
  return '<!DOCTYPE html><html lang="sk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head>' +
    '<body style="margin:0;padding:0;background:#000000">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="background-color:#000000;background-image:linear-gradient(to top,' + k + ',#000000 46%)"><tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px"><tr><td style="padding:30px 28px 34px">' +
    '<p style="margin:0;' + f + 'font-size:15px;font-weight:600;letter-spacing:.3px;color:#f3f1ec">RACKOPHOTO</p>' +
    '<h1 style="margin:44px 0 0;' + f + 'font-size:40px;line-height:1.04;font-weight:600;letter-spacing:-1px;color:#f3f1ec">' + esc(s.meno) + '<br>chystá ' + esc(s.typ.toLowerCase()) + '</h1>' +
    '<p style="margin:26px 0 0;' + f + 'font-size:19px;line-height:1.5;color:#f3f1ec">' + esc(s.text).replace(/\r?\n/g, '<br>') + '</p>' +
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:38px 0 0"><tr><td bgcolor="#f3f1ec" style="background:#f3f1ec"><a href="' + esc(odkaz) + '" style="display:inline-block;padding:14px 28px;' + f + 'font-size:18px;font-weight:500;color:#000000;text-decoration:none">Odpovedať</a></td></tr></table>' +
    '<p style="margin:16px 0 0;' + f + 'font-size:18px;color:#f3f1ec"><a href="' + esc(odkaz) + '" style="color:#f3f1ec;text-decoration:underline">' + esc(s.kontakt) + '</a></p>' +
    '<p style="margin:56px 0 0;' + f + 'font-size:14px;line-height:1.4;color:#cfcdc8">Poslané ' + s.odkial + ' rackophoto.sk, ' + cas + '</p>' +
    '</td></tr></table></td></tr></table></body></html>';
}
