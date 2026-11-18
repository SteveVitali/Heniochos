/**
 * The template's only export. A part that copies this package replaces it with its public
 * surface; module evaluation stays free of side effects (spec §2.4 invariant 5).
 */
export interface TemplateInfo {
  readonly name: string;
  readonly runtime: string;
}

export const templateName = "package-template";

export function describeTemplate(): TemplateInfo {
  return { name: templateName, runtime: `node ${process.versions.node}` };
}
