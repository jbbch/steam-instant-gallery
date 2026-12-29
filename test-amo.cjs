const { test } = require('node:test');
const assert = require('node:assert/strict');
const { submit } = require('./submit-amo.cjs');
const version = '1.2.0';
const zip = Buffer.from('fake ZIP');
const notes = '## 1.2.0\n\n- New feature\n\n## 1.1.0\nOld';
const uuid = '0123456789abcdef0123456789abcdef';
const listed = { version, channel: 'listed' };

test('listed submission polls validation and sends only matching release notes', async () => {
  const calls = [];
  const result = await submit(version, zip, notes, async (path, body) => {
    calls.push(path);
    if (calls.length === 1) return { results:[] };
    if (calls.length === 2) {
      assert.equal(body.get('channel'), 'listed');
      assert.deepEqual(Buffer.from(await body.get('upload').arrayBuffer()), zip);
      return {uuid, processed:false};
    }
    if (calls.length === 3) {
      assert.equal(path, 'upload/' + uuid + '/');
      return {...listed, processed:true, valid:true};
    }
    assert.equal(JSON.parse(body).upload, uuid);
    assert.deepEqual(JSON.parse(body).release_notes, {'en-US':'- New feature'});
    return listed;
  }, async () => {});
  assert.match(result, /Submitted/);
  assert.equal(calls.length, 4);
});

test('retry skips existing versions including pending ones', async () => {
  assert.match(await submit(version, zip, notes, async (path, body) => {
    assert.equal(body, undefined);
    return path.endsWith('page=1') ? {results:[],next:true} : {results:[listed]};
  }), /Already present/);
});

test('validation failure, wrong version or timeout prevents submission', async () => {
  for (const change of [{valid:false}, {version:'9.0.0'}, {processed:false}]) {
    const api = async path => {
      if (path.includes('?')) return {results:[]};
      assert.ok(path.startsWith('upload/'));
      return {...listed, uuid, processed:true, valid:true, ...change};
    };
    await assert.rejects(submit(version, zip, notes, api, async () => {}), /rejected|timed out/);
  }
  await assert.rejects(submit(version, zip, '', async () => {}), /Missing version/);
});
