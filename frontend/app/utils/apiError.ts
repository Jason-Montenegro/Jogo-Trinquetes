// Turns a failed API call into a message for the user.
// Backend messages are English and meant for logs, so only the error code is used here.
export function apiErrorMessage(error: unknown): string {
  const data = (error as { data?: ApiAuthError } | undefined)?.data;
  if (data?.error?.code === "VALIDATION_FAILED")
    return "Datos inválidos: revisa los campos del producto.";
  return "No se pudo guardar el producto. Intenta de nuevo.";
}
