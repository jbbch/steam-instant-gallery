// Run only with a verified release ZIP. No external dependencies.
const { createHmac, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const { setTimeout: sleep } = require('node:timers/promises');

const base = 'https://addons.mozilla.org/api/v5/addons/';
const versions = 'addon/steam-instant-gallery-18c7c40d@addons.local/versions/';

function authorization() {
  const { AMO_JWT_ISSUER: iss, AMO_JWT_SECRET: secret } = process.env;
  if (!iss || !secret) throw Error('Missing AMO GitHub secrets');
  const encode = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const iat = Math.floor(Date.now() / 1000);
  const claims = { iss, iat, exp: iat + 120, jti: randomUUID() };
  const message = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode(claims);
  const signature = createHmac('sha256', secret).update(message).digest('base64url');
  return 'JWT ' + message + '.' + signature;
}

async function request(path, body) {
  const headers = { Authorization: authorization() };
  if (typeof body === 'string') headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET', body, headers,
    redirect: 'error', signal: AbortSignal.timeout(60000)
  });
  // Never print headers, tokens or raw API responses.
  if (!response.ok) throw Error('AMO ' + path + ' returned HTTP ' + response.status);
  return response.json();
}

async function submit(version, zip, changelog, api = request, wait = sleep) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Invalid version');
  const section = changelog.split(/^## /m).find(s => s.split(/\r?\n/)[0].trim() === version);
  const notes = section?.slice(section.indexOf('\n') + 1).trim();
  if (!notes) throw Error('Missing version section in CHANGELOG.md');
  for (let page = 1; ; page++) {
    const list = await api(versions + '?filter=all_with_unlisted&page=' + page);
    const match = list.results.find(row => row.version === version);
    if (match) {
      if (match.channel !== 'listed') throw Error('Version already used on another AMO channel');
      return 'Already present on AMO. No new submission.';
    }
    if (!list.next) break;
  }

  const body = new FormData();
  body.set('channel', 'listed');
  body.set('upload', new Blob([zip], { type: 'application/zip' }), 'extension.zip');
  let upload = await api('upload/', body);
  if (!/^[a-f0-9-]{32,36}$/i.test(upload.uuid || '')) throw Error('Missing AMO upload ID');
  const id = upload.uuid;
  for (let attempt = 0; !upload.processed && attempt < 60; attempt++) {
    await wait(5000);
    upload = await api('upload/' + id + '/');
  }
  if (!upload.processed) throw Error('AMO validation timed out. Retry the release manually.');
  if (!upload.valid || upload.channel !== 'listed' || upload.version !== version) {
    throw Error('AMO rejected the upload or returned unexpected metadata. Upload ' + id);
  }
  const created = await api(versions, JSON.stringify({
    upload: id, release_notes: { 'en-US': notes },
    approval_notes: 'Readable source packaged directly without compilation or minification. Test on https://store.steampowered.com/app/3874950/ with cache disabled.'
  }));
  if (created.version !== version || created.channel !== 'listed') throw Error('Check AMO submission status');
  return 'Submitted for Mozilla review. Publication is pending.';
}

module.exports = { submit };
if (require.main === module) {
  const version = process.env.TAG.slice(1);
  submit(version, fs.readFileSync('release.zip'), fs.readFileSync('release-notes.md', 'utf8'))
    .then(status => {
      const summary = 'Mozilla Add-ons v' + version + ' — ' + status;
      console.log(summary);
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
    }).catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
}
