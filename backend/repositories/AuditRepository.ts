import { db } from "../db/index.ts";
import { auditoria } from "../db/schema.ts";

type Executor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function recordAudit(
  actor: string | null,
  action: string,
  reference: string | null = null,
  data: Record<string, unknown> | null = null,
  executor: Executor = db,
) {
  await executor.insert(auditoria).values({
    actor,
    accion: action,
    referencia: reference,
    datos: data,
  });
}

export async function recordAuditSafely(
  ...args: Parameters<typeof recordAudit>
) {
  try {
    await recordAudit(...args);
  } catch {
    console.error("No se pudo guardar el evento de auditoría:", args[1]);
  }
}
