// Turns a failed API call into a message for the user.
export function apiErrorMessage(error: unknown): string {
  const data = (
    error as { data?: { message?: string; fields?: string[] } } | undefined
  )?.data;
  if (data?.fields?.length) return `Datos inválidos: ${data.fields.join(", ")}`;
  return data?.message ?? "No se pudo guardar el producto. Intenta de nuevo.";
}
