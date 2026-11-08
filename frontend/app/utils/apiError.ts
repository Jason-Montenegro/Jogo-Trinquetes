// Turns a failed API call into a message for the user.
// Backend messages are English and meant for logs, so only the error code is used here.
export function apiErrorMessage(error: unknown): string {
  const data = (error as { data?: ApiAuthError } | undefined)?.data;
  if (data?.error?.code === "VALIDATION_FAILED")
    return "Datos inválidos: revisa los campos del producto.";
  return "No se pudo guardar el producto. Intenta de nuevo.";
}

export function stockErrorMessage(error: unknown): string {
  const code = (error as { data?: ApiAuthError } | undefined)?.data?.error
    ?.code;
  if (code === "INSUFFICIENT_STOCK")
    return "No hay suficientes existencias para esta salida.";
  if (code === "STOCK_LIMIT_EXCEEDED")
    return "Las existencias superarían el máximo permitido.";
  if (code === "UNKNOWN_PRODUCT") return "Este producto ya no existe.";
  if (code === "VALIDATION_FAILED")
    return "Datos inválidos: revisa la operación, la cantidad y la fecha.";
  return "No se pudo registrar la actualización. Intenta de nuevo.";
}

export function categoryErrorMessage(error: unknown): string {
  const code = (error as { data?: ApiAuthError } | undefined)?.data?.error
    ?.code;
  if (code === "CATEGORY_ALREADY_EXISTS")
    return "Ya existe una categoría con este nombre.";
  if (code === "CATEGORY_HAS_PRODUCTS")
    return "No se puede eliminar una categoría que tiene productos.";
  if (code === "UNKNOWN_CATEGORY") return "Esta categoría ya no existe.";
  if (code === "VALIDATION_FAILED")
    return "Datos inválidos: revisa los campos de la categoría.";
  return "No se pudo completar la operación. Intenta de nuevo.";
}
