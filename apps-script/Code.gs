/**
 * Contact form endpoint for ktrdata.in (Google Apps Script web app).
 *
 * Emails each valid message to the account that owns this script, with
 * Reply-To set to the sender, so replying in Gmail answers them directly.
 * If the script is bound to a Google Sheet, each message is also logged there.
 *
 * Spam protection, no third-party service:
 *   - honeypot field ("website") that people never see or fill in
 *   - minimum time between the form appearing and being sent
 *   - per-sender and overall rate limits
 *   - server-side validation of every field
 *
 * Deploy: Deploy > Manage deployments > edit the existing deployment >
 *   Version: New version, Execute as: Me, Who has access: Anyone.
 * Editing the existing deployment keeps the same /exec URL.
 */

var LIMITS = {
  name: 100,
  email: 254,
  subject: 150,
  message: 5000,
  minMessage: 10,
  minFillMs: 3000,        // faster than this is almost certainly a bot
  perSenderPer10Min: 3,
  overallPerHour: 30
};

function doPost(e) {
  try {
    var data = parseBody_(e);

    // Bots: pretend success so they learn nothing, but send nothing.
    if (data.website) return json_({ ok: true });
    if (Number(data.elapsed) < LIMITS.minFillMs) return json_({ ok: true });

    var errors = validate_(data);
    if (errors.length) return json_({ ok: false, error: 'invalid', fields: errors });

    if (!withinRateLimits_(data.email)) {
      return json_({ ok: false, error: 'rate_limited' });
    }

    var subject = '[ktrdata.in] ' + (data.subject || 'Message from ' + data.name);
    var body =
      'Name: ' + data.name + '\n' +
      'Email: ' + data.email + '\n' +
      'Subject: ' + (data.subject || '(none)') + '\n' +
      'Sent: ' + new Date().toISOString() + '\n\n' +
      data.message + '\n';

    MailApp.sendEmail({
      to: Session.getEffectiveUser().getEmail(),
      replyTo: data.email,
      subject: subject,
      body: body,
      name: 'ktrdata.in contact form'
    });

    logToSheet_(data);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

// A GET shows that the deployment is reachable (useful for checking access).
function doGet() {
  return json_({ ok: true, service: 'ktrdata.in contact form' });
}

function parseBody_(e) {
  var raw = {};
  if (e && e.postData && e.postData.contents) {
    try { raw = JSON.parse(e.postData.contents); } catch (ignore) { raw = {}; }
  }
  if (e && e.parameter) {
    for (var k in e.parameter) if (!(k in raw)) raw[k] = e.parameter[k];
  }
  function clean(v, max) { return String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim().slice(0, max); }
  return {
    name: clean(raw.name, LIMITS.name),
    email: clean(raw.email, LIMITS.email).toLowerCase(),
    subject: clean(raw.subject, LIMITS.subject).replace(/\n/g, ' '),
    message: clean(raw.message, LIMITS.message),
    website: clean(raw.website, 200),
    elapsed: Number(raw.elapsed) || 0
  };
}

function validate_(d) {
  var errors = [];
  if (!d.name) errors.push('name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) errors.push('email');
  if (d.message.length < LIMITS.minMessage) errors.push('message');
  return errors;
}

function withinRateLimits_(email) {
  var cache = CacheService.getScriptCache();
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var senderKey = 'sender:' + Utilities.base64EncodeWebSafe(
      Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email));
    var overallKey = 'overall:' + Math.floor(Date.now() / 3600000);
    var sender = Number(cache.get(senderKey)) || 0;
    var overall = Number(cache.get(overallKey)) || 0;
    if (sender >= LIMITS.perSenderPer10Min || overall >= LIMITS.overallPerHour) return false;
    cache.put(senderKey, String(sender + 1), 600);
    cache.put(overallKey, String(overall + 1), 3600);
    return true;
  } finally {
    lock.releaseLock();
  }
}

function logToSheet_(d) {
  var ss = SpreadsheetApp.getActiveSpreadsheet && SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return; // standalone script: email only
  var sheet = ss.getSheetByName('Messages') || ss.insertSheet('Messages');
  if (sheet.getLastRow() === 0) sheet.appendRow(['Received', 'Name', 'Email', 'Subject', 'Message']);
  // Prefix values that a spreadsheet would treat as formulas.
  function safe(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }
  sheet.appendRow([new Date(), safe(d.name), safe(d.email), safe(d.subject), safe(d.message)]);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
