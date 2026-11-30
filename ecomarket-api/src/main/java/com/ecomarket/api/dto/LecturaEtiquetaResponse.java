package com.ecomarket.api.dto;

import java.util.List;

/** origen: ia (leido por el proveedor), reglas (solo palabras clave) o sin_ia (no se pudo leer la foto). */
public record LecturaEtiquetaResponse(
        String ingredientes,
        List<OpcionResponse> etiquetas,
        List<OpcionResponse> alergenos,
        String origen,
        String aviso
) {
}
