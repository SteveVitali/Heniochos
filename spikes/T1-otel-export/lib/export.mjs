// THROWAWAY spike code for unit T1. Not product code; nothing outside spikes/T1-otel-export may import it.
// Adapts projected span records to the OTel JS SDK's ReadableSpan / ReadableLogRecord and exports them
// with the stock OTLP/HTTP protobuf exporters: any SpanExporter can consume the projection.
import { SpanKind, TraceFlags } from '@opentelemetry/api';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-proto';
import { SEMCONV_SCHEMA_URL } from './project.mjs';

const hr = (us) => [Math.floor(us / 1e6), Math.round((us % 1e6) * 1000)];
const KIND = { INTERNAL: SpanKind.INTERNAL, CLIENT: SpanKind.CLIENT, SERVER: SpanKind.SERVER };

export function makeResource(extra = {}) {
  return resourceFromAttributes({ 'service.name': 'heniochos-t1-spike', 'service.version': '0.0.0-spike', 'heniochos.mapping.version': 'heniochos/otel-genai@1', ...extra });
}
const scope = { name: 'heniochos.trace', version: '0.0.0-spike', schemaUrl: SEMCONV_SCHEMA_URL };

export function toReadableSpans(records, resource) {
  return records.map((r) => ({
    name: r.name, kind: KIND[r.kind],
    spanContext: () => ({ traceId: r.traceId, spanId: r.spanId, traceFlags: TraceFlags.SAMPLED }),
    parentSpanContext: r.parentSpanId ? { traceId: r.traceId, spanId: r.parentSpanId, traceFlags: TraceFlags.SAMPLED, isRemote: false } : undefined,
    startTime: hr(r.startUs), endTime: hr(r.endUs), duration: hr(Math.max(0, r.endUs - r.startUs)), ended: true,
    status: r.status, attributes: r.attributes,
    links: r.links.map((l) => ({ context: { traceId: l.traceId, spanId: l.spanId, traceFlags: TraceFlags.SAMPLED }, attributes: l.attributes })),
    events: r.events.map((e) => ({ name: e.name, time: hr(e.timeUs), attributes: e.attributes, droppedAttributesCount: 0 })),
    resource, instrumentationScope: scope, droppedAttributesCount: 0, droppedEventsCount: 0, droppedLinksCount: 0,
  }));
}

export function toLogRecords(logs, resource) {
  return logs.map((l) => ({
    hrTime: hr(l.timeUs), hrTimeObserved: hr(l.timeUs), eventName: l.eventName, severityNumber: 9, severityText: 'INFO',
    spanContext: { traceId: l.traceId, spanId: l.spanId, traceFlags: TraceFlags.SAMPLED }, attributes: l.attributes, droppedAttributesCount: 0,
    resource, instrumentationScope: scope,
  }));
}

const call = (exporter, items) => new Promise((resolve) => exporter.export(items, (res) => resolve(res)));

export async function exportSpans(url, readable) {
  const ex = new OTLPTraceExporter({ url, timeoutMillis: 10000 });
  const t0 = performance.now(); const res = await call(ex, readable); const ms = performance.now() - t0;
  await ex.shutdown();
  return { code: res.code, error: res.error ? String(res.error.message ?? res.error).slice(0, 200) : undefined, ms };
}

export async function exportLogs(url, records) {
  const ex = new OTLPLogExporter({ url, timeoutMillis: 10000 });
  const t0 = performance.now(); const res = await call(ex, records); const ms = performance.now() - t0;
  await ex.shutdown();
  return { code: res.code, error: res.error ? String(res.error.message ?? res.error).slice(0, 200) : undefined, ms };
}
