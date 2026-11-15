/**
 * The shared host-containment vectors (SD-099, SD-104; ADR-183; D-T29-6). `authority`'s `contains`
 * (T29, ADR-129) and `egress`'s host matcher (T47) have no edge between them, so each suite runs this
 * one set and the two agree on every entry: a wildcard holds every depth below its domain but never
 * the domain itself, an IP literal is never under a wildcard, and the port must be equal. Each entry
 * is a grant's host entry, a canonical concrete request `host:port`, and whether the grant holds it.
 * Resolved-address re-checks are not host containment; they stay the broker's (T59).
 */
export interface HostVector {
  readonly grant: string;
  readonly request: string;
  readonly within: boolean;
}

const v = (grant: string, request: string, within: boolean): HostVector => Object.freeze({ grant, request, within });

export const HOST_VECTORS: readonly HostVector[] = Object.freeze([
  v("*.example.com:443", "api.example.com:443", true),
  v("*.example.com:443", "a.b.example.com:443", true),
  v("*.example.com:443", "example.com:443", false),
  v("*.example.com:443", "api.example.com:80", false),
  v("*.example.com:443", "evilexample.com:443", false),
  v("*.example.com:443", "example.com.evil.test:443", false),
  v("*.example.com:443", "10.0.0.1:443", false),
  v("*.example.com:443", "[::1]:443", false),
  v("*.a.example.com:443", "b.example.com:443", false),
  v("api.example.com:443", "api.example.com:443", true),
  v("api.example.com:443", "x.api.example.com:443", false),
  v("api.example.com:443", "api.example.com:8443", false),
  v("localhost:8080", "localhost:8080", true),
  v("10.0.0.1:443", "10.0.0.1:443", true),
  v("10.0.0.1:443", "10.0.0.2:443", false),
  v("[::1]:11434", "[::1]:11434", true),
  v("[::1]:11434", "127.0.0.1:11434", false),
]);
