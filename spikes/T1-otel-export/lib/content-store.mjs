// THROWAWAY spike code for unit T1. Not product code; nothing outside spikes/T1-otel-export may import it.
// Minimal stand-in for R2's content store (R2 §4): captured content is encrypted from its first write
// under the erasure scope's data key (AES-256-GCM) and referenced by a keyed digest (hmac-sha256),
// per Q-48; structural artifacts use plain sha256 and are not encrypted. Keys live in a separate
// keystore object; erase(scope) zeroizes and drops the keys.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';

export class Keystore {
  #keys = new Map(); // scopeId -> { dek: Buffer, mac: Buffer }
  #destroyed = new Map(); // scopeId -> iso time
  keys(scopeId) {
    if (this.#destroyed.has(scopeId)) return { destroyed: this.#destroyed.get(scopeId) };
    let k = this.#keys.get(scopeId);
    if (!k) { k = { dek: randomBytes(32), mac: randomBytes(32) }; this.#keys.set(scopeId, k); }
    return k;
  }
  destroy(scopeId, at) {
    const k = this.#keys.get(scopeId);
    if (k) { k.dek.fill(0); k.mac.fill(0); this.#keys.delete(scopeId); }
    this.#destroyed.set(scopeId, at);
  }
}

export class ContentStore {
  constructor(keystore) { this.ks = keystore; this.blobs = new Map(); }
  // captured content: keyed digest + ciphertext under the conversation scope
  putContent(scopeId, bytes, mediaType) {
    const k = this.ks.keys(scopeId);
    if (k.destroyed) throw new Error('scope erased');
    const d = 'hmac-sha256:' + createHmac('sha256', k.mac).update(bytes).digest('hex');
    if (!this.blobs.has(d)) {
      const iv = randomBytes(12);
      const c = createCipheriv('aes-256-gcm', k.dek, iv);
      const ct = Buffer.concat([c.update(bytes), c.final()]);
      this.blobs.set(d, { scopeId, iv, ct, tag: c.getAuthTag(), class: 'content' });
    }
    return { d, n: bytes.length, t: mediaType };
  }
  // structural artifact: plain sha256, not encrypted (R2 §4.3 classes)
  putStructural(bytes, mediaType) {
    const d = 'sha256:' + createHash('sha256').update(bytes).digest('hex');
    if (!this.blobs.has(d)) this.blobs.set(d, { class: 'structural', bytes: Buffer.from(bytes) });
    return { d, n: bytes.length, t: mediaType };
  }
  read(ref) {
    const b = this.blobs.get(ref.d);
    if (!b) return { state: 'missing' };
    if (b.class === 'structural') return { state: 'ok', bytes: b.bytes };
    const k = this.ks.keys(b.scopeId);
    if (k.destroyed) return { state: 'erased', at: k.destroyed };
    const dc = createDecipheriv('aes-256-gcm', k.dek, b.iv);
    dc.setAuthTag(b.tag);
    return { state: 'ok', bytes: Buffer.concat([dc.update(b.ct), dc.final()]) };
  }
}
