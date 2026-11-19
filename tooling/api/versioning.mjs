// Schema-id versioning (REQ-DX-164; SD-157; ADR-043). Record and document schemas carry their own
// ids, `heniochos/<name>@<major>`, independent of package versions (T3's pipeline writes one file
// per id and major). The rules over the package reports:
// - a schema major runs beside its predecessor: `<name>@<n>` with n > 1 needs `<name>@<n-1>`;
// - ledger kinds are never migrated: readers keep upcasters forever, so a policy migration whose
//   subject is a kind is refused; a document `apiVersion` may be migrated;
// - a document `apiVersion` retires one year after the date its deprecation record carries.
// The semver gate (semver.mjs) adds the history rules: removing a major, an upcaster, or an
// `apiVersion` before its retirement date.
import { finding } from "../lib/common.mjs";
import { addMonths } from "./deprecations.mjs";

const R = "REQ-DX-164";
const ID = /^(heniochos\/[a-z0-9/-]+)@(0|[1-9][0-9]*)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** `heniochos/<name>@<major>` as { name, major }, or null. */
export const parseSchemaId = (id) => {
  const m = ID.exec(String(id));
  return m ? { name: m[1], major: Number(m[2]) } : null;
};

/** The retirement date of a document `apiVersion`: one year after its record's `deprecated` date, or null without one. */
export const apiVersionRetirement = (record) =>
  DATE.test(record?.deprecated ?? "") ? addMonths(record.deprecated, 12) : null;

/** Findings over the package reports ([{ path, pkg }] with `path` the package report's location). */
export function checkSchemaVersions(reports) {
  const out = [];
  const ids = new Set(reports.flatMap((r) => Object.keys(r.pkg.schemas)));
  for (const { path, pkg } of reports) {
    for (const id of Object.keys(pkg.schemas)) {
      const p = parseSchemaId(id);
      if (p && p.major > 1 && !ids.has(`${p.name}@${p.major - 1}`)) {
        out.push(finding(R, "schema-predecessor-missing", path));
      }
    }
    for (const m of pkg.migrations) {
      if (m.kind !== undefined) {
        out.push(finding(R, "ledger-kind-migration", path));
      } else if (m.apiVersion === undefined) {
        out.push(finding(R, "migration-subject-unknown", path));
      }
    }
  }
  return out;
}
