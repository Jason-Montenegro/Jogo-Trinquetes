// Turns a failed API call into a message for the user.
// Backend messages are English and meant for logs, so only the error code is used here.
export function apiErrorMessage(error: unknown): string {
  const data = (error as { data?: ApiAuthError } | undefined)?.data;
  if (data?.error?.code === "VALIDATION_FAILED")
    return "Datos inválidos: revisa los campos del producto.";
  return "No se pudo guardar el producto. Intenta de nuevo.";
}

export function categoryErrorMessage(error: unknown): string {
  const code = (error as { data?: ApiAuthError } | undefined)?.data?.error
    ?.code;
  if (code === "CATEGORY_ALREADY_EXISTS")
    return "Ya existe una categoría con este nombre.";
  if (code === "PROTECTED_CATEGORY")
    return "Sin categoría no puede renombrarse, desactivarse ni eliminarse.";
  if (code === "UNKNOWN_CATEGORY") return "Esta categoría ya no existe.";
  if (code === "VALIDATION_FAILED")
    return "Datos inválidos: revisa los campos de la categoría.";
  return "No se pudo completar la operación. Intenta de nuevo.";
}
