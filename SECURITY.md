# Security

## Status

No security contact is named, and no private reporting route has been set up or exercised. Both are the project operator's to put in place before the first public release (HUMAN-H9). This file lists them only once they exist. Until then nothing is published, so no version is supported.

## Reporting

Until a private route is listed here, do not put vulnerability details, exploit code or captured run content in an issue, a pull request or any other public place.

## Supported versions

| Package | Supported versions |
|---|---|
| every package | none: nothing has been released |

Once there is a release, the current stable major is supported, and the previous major for at least six months after its successor. End dates are announced in advance. If staffing cannot sustain that, the release is delayed or limited rather than support being implied.

## Disclosure and response targets

These targets take effect when the private route is set up and staffed:
- acknowledgement within three business days;
- initial triage within seven calendar days;
- updates at least every seven days;
- coordinated disclosure within 90 days, or an adjustment explained to the reporter.

They are the project's service targets, not conditions on reporters. An advisory states the severity, the exact affected versions and targets, the mitigations, the fixed versions and the residual risk together, and credits a reporter only with their consent. A security fix may ship out of cadence, but it never bypasses the dependency age, provenance or rights checks. Its one route past the age floor is the recorded security-fix review.

## Private security evidence

- **Encrypted from the first write.** Reports, exploit material and any captured run content are encrypted from their first write, under a key held in separate custody:
  - the ledger's content store encrypts captured content under its erasure scope's data key;
  - the `keystore` part holds the keys, apart from any store that holds encrypted content;
  - `@heniochos/contracts/authority` declares the content, erasure and keystore types both use.
- **Only reviewed metadata is public.** A public record carries only reviewed metadata or a redacted rationale. An encrypted evidence reference never exposes a credential or a reporter's identity without that reporter's approval.
- **Until those mechanisms exist, nothing holds private evidence.** The supply-chain audit store refuses a confidential attachment rather than storing it unencrypted.
