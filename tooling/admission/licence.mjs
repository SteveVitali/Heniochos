// Licence classification (SD-014; REQ-ARCH-1110, REQ-PLAT-200, REQ-PLAT-201, REQ-PLAT-202; ADR-090).
// A subject is one artifact's exact file set in one distribution scope. Its terms come only from the
// licence texts it ships; a manifest or forge identifier is recorded, and any disagreement with the
// files is kept, but it never classifies. Only the reviewed permissive set is admitted automatically;
// other OSI terms go to a scoped human review and are never denied; known non-OSI terms are denied;
// a missing, unknown, modified or contradictory text blocks automatic admission. Pure, dependency-free.
import { jsonDigest } from "../lib/canonical.mjs";
import { DISTRIBUTION_SCOPES, IDS, INSTANT_PATTERN, OBLIGATIONS } from "./schemas.mjs";

const LICENCE_FILE = /^(licen[cs]e|copying|unlicen[cs]e)([-._].*)?$/i;
const NOTICE_FILE = /^(notice|third[-_]?party[-_]?notices?)([-._].*)?$/i;
const base = (path) => path.split("/").at(-1);
export const isLicenceFile = (path) => LICENCE_FILE.test(base(path));
export const isNoticeFile = (path) => NOTICE_FILE.test(base(path));

/** Lower-case words, everything else one space: the form fingerprints are matched in. */
export const normalizeText = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const contains = (norm, phrase) => ` ${norm} `.includes(` ${phrase} `);
const carries = (norm, t) =>
  Boolean(t) && t.all.every((p) => contains(norm, p)) && !t.none.some((p) => contains(norm, p));
/** Whether `text` carries every fingerprint phrase of `id` (and none of its exclusions), whatever else it carries. */
export const carriesText = (text, rules, id) => carries(normalizeText(text), rules.texts[id]);
/** The recognised texts `text` carries, matched once over its normal form. */
export const textsCarried = (text, rules) => {
  const norm = normalizeText(text);
  return Object.keys(rules.texts).filter((id) => carries(norm, rules.texts[id]));
};

/** One licence file's terms: the single recognised text it is, or null with why (unknown, ambiguous, modified). */
export function identifyText(text, rules) {
  const hits = textsCarried(text, rules);
  if (hits.length !== 1) {
    return { terms: null, code: hits.length ? "licence-text-ambiguous" : "licence-text-unknown" };
  }
  const norm = normalizeText(text);
  if (
    norm.split(" ").length > rules.texts[hits[0]].maxWords ||
    rules.customMarkers.some((m) => contains(norm, m))
  ) {
    return { terms: null, code: "licence-text-modified" };
  }
  return { terms: hits[0], code: null };
}

/** An SPDX expression as its disjunctive normal form: each branch a list of licence ids (AND binds tighter than OR); null when malformed. */
export function spdxBranches(expression) {
  const tokens = typeof expression === "string" ? (expression.match(/\(|\)|[^\s()]+/g) ?? []) : [];
  let i = 0;
  const op = (w) => tokens[i]?.toUpperCase() === w && ++i;
  const atom = () => {
    if (tokens[i] === "(") {
      i++;
      const e = or();
      if (tokens[i++] !== ")") {
        throw new Error("unbalanced");
      }
      return e;
    }
    const id = tokens[i++];
    if (
      !id ||
      !/^[A-Za-z0-9][A-Za-z0-9.+-]*$/.test(id) ||
      ["AND", "OR", "WITH"].includes(id.toUpperCase())
    ) {
      throw new Error("not an id");
    }
    if (op("WITH")) {
      const ex = tokens[i++];
      if (!ex || !/^[A-Za-z0-9.+-]+$/.test(ex)) {
        throw new Error("no exception");
      }
      return [[`${id} WITH ${ex}`]];
    }
    return [[id]];
  };
  const and = () => {
    let e = atom();
    while (op("AND")) {
      const r = atom();
      e = e.flatMap((x) => r.map((y) => [...new Set([...x, ...y])]));
    }
    return e;
  };
  const or = () => {
    let e = and();
    while (op("OR")) {
      e = [...e, ...and()];
    }
    return e;
  };
  try {
    const e = or();
    return i === tokens.length && tokens.length ? e : null;
  } catch {
    return null;
  }
}
/** A licence id without its -only, -or-later or + suffix: the text family a licence file can show. */
export const family = (id) => id.replace(/-(only|or-later)$/, "").replace(/\+$/, "");

/**
 * The subject record for one artifact's exact file set: `files` is every shipped file as
 * { path, sha256, text? } (text needed for licence and notice files), paths relative to the package root.
 */
export function licenceSubject(
  { identity, scope, files, declaredExpression = null, forgeExpression = null },
  rules,
) {
  if (!DISTRIBUTION_SCOPES.includes(scope)) {
    throw new Error(`unknown distribution scope ${scope}`);
  }
  const at = (f) => ({ path: f.path, digest: `sha256:${f.sha256}` });
  return {
    schema: IDS.licenceSubject,
    identity: { target: null, ...identity },
    scope,
    fileSetDigest: jsonDigest(
      files.map((f) => [f.path, f.sha256]).sort((x, y) => (x[0] < y[0] ? -1 : 1)),
    ),
    declaredExpression: typeof declaredExpression === "string" ? declaredExpression : null,
    forgeExpression,
    observedTerms: files
      .filter((f) => isLicenceFile(f.path))
      .sort((x, y) => (x.path < y.path ? -1 : 1))
      .map((f) => ({ ...at(f), ...identifyText(f.text ?? "", rules) })),
    notices: files
      .filter((f) => isNoticeFile(f.path))
      .map(at)
      .sort((x, y) => (x.path < y.path ? -1 : 1)),
    bundledSubjects: [],
  };
}

const text = (v) => typeof v === "string" && v.trim().length > 0;
/** The fields a scoped licence review lacks: its exact subject and scope, an allow or deny decision with the expression and obligations it accepts, a rationale and a human review. */
export function checkLicenceReview(r) {
  if (r?.schema !== IDS.licenceReview) {
    return ["record-type"];
  }
  const checks = {
    subject: /^sha256:[0-9a-f]{64}$/.test(r.subject ?? ""),
    scope: DISTRIBUTION_SCOPES.includes(r.artifactScope),
    decision: ["allow", "deny"].includes(r.decision) && spdxBranches(r.expression) !== null,
    obligations:
      Array.isArray(r.obligations) && r.obligations.every((o) => OBLIGATIONS.includes(o)),
    rationale: text(r.rationale),
    "human-review":
      text(r.review?.reviewer) &&
      new RegExp(INSTANT_PATTERN).test(r.review?.reviewedAt ?? "") &&
      r.review?.interactive === true,
  };
  return Object.entries(checks)
    .filter(([, ok]) => !ok)
    .map(([k]) => k);
}

/** Classifies `subject` under the trusted policy's `rules.licence`; `reviews` are scoped human decisions, applied only to their exact subject. */
export function classifyLicence(subject, rules, { policyDigest, reviews = [] }) {
  const reasons = [];
  const branchChoices = [];
  const disagreements = [];
  const reason = (code, path = null) => reasons.push({ code, path });
  const atRoot = subject.observedTerms.filter((t) => !t.path.includes("/"));
  const nested = subject.observedTerms.filter((t) => t.path.includes("/"));
  for (const t of subject.observedTerms) {
    if (!t.terms) {
      reason(t.code, t.path);
    }
  }
  if (!atRoot.length) {
    reason("licence-file-missing");
  }
  const offered = [...new Set(atRoot.map((t) => t.terms).filter(Boolean))];
  const offers = (id) => offered.includes(family(id));
  const declared =
    subject.declaredExpression === null ? null : spdxBranches(subject.declaredExpression);
  // The files decide; a declared expression only joins several root grants or chooses among them.
  let chosen = offered.length === 1 ? offered : [];
  const viable = (declared ?? []).filter((b) => b.every(offers));
  if (
    offered.length > 1 &&
    (!declared ||
      [...new Set(declared.flat().map(family))].sort().join() !== [...offered].sort().join())
  ) {
    reason("licence-terms-contradictory");
  } else if (viable.length) {
    const rank = (b) =>
      b.every((id) => rules.permissive.includes(family(id)))
        ? Math.max(...b.map((id) => rules.branchPreference.indexOf(family(id))))
        : Infinity;
    chosen = viable.reduce((best, b) => (rank(b) < rank(best) ? b : best));
    if (declared.length > 1) {
      branchChoices.push({
        expression: subject.declaredExpression,
        selected: chosen.join(" AND "),
        offeredBy: atRoot
          .filter((t) => chosen.some((id) => family(id) === t.terms))
          .map((t) => t.path),
      });
    }
  }
  const expression = chosen.length ? chosen.join(" AND ") : null;
  if (subject.declaredExpression !== null && !(declared && viable.some((b) => b === chosen))) {
    disagreements.push({
      source: "manifest",
      reported: subject.declaredExpression,
      concluded: expression,
    });
  }
  if (
    subject.forgeExpression !== null &&
    family(subject.forgeExpression) !== (expression && family(expression))
  ) {
    disagreements.push({
      source: "forge",
      reported: subject.forgeExpression,
      concluded: expression,
    });
  }
  // A grant in a subtree combines with the root's: every term's obligations apply. With no single
  // conclusion, every root grant counts, so a contradictory set that includes non-OSI terms is denied.
  const terms = [
    ...new Set([
      ...(chosen.length ? chosen.map(family) : offered),
      ...nested.map((t) => t.terms).filter(Boolean),
    ]),
  ];
  const where = (id) => subject.observedTerms.find((t) => t.terms === id)?.path ?? null;
  for (const id of terms) {
    if (rules.nonOsi.includes(id)) {
      reason("licence-not-osi", where(id));
    } else if (!rules.permissive.includes(id)) {
      reason("licence-osi-review", where(id));
    }
  }
  let verdict = terms.some((id) => rules.nonOsi.includes(id))
    ? "deny"
    : reasons.length
      ? "review"
      : "allow";
  let code = {
    allow: "licence/allowed",
    review: "licence/review_required",
    deny: "licence/denied",
  }[verdict];
  let reviewer = null;
  let obligations = OBLIGATIONS.filter((o) =>
    terms.some((id) => (rules.obligations[id] ?? ["other"]).includes(o)),
  );
  const review =
    verdict === "review"
      ? reviews.find(
          (r) =>
            r.subject === jsonDigest(subject) &&
            r.artifactScope === subject.scope &&
            !checkLicenceReview(r).length,
        )
      : null;
  if (review) {
    ({ verdict, code, reviewer, obligations } = {
      verdict: review.decision,
      code: "licence/reviewed",
      reviewer: jsonDigest(review),
      obligations: OBLIGATIONS.filter((o) => review.obligations.includes(o)),
    });
  }
  return {
    schema: IDS.licenceDecision,
    subject: jsonDigest(subject),
    policyDigest,
    verdict,
    code,
    expression: review ? review.expression : expression,
    branchChoices,
    obligations,
    disagreements,
    reasons,
    evidenceRefs: [...new Set(subject.observedTerms.map((t) => t.digest))].sort(),
    reviewer,
    artifactScope: subject.scope,
  };
}
