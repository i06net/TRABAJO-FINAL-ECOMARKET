package com.ecomarket.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Etiquetas y alergenos que el comerciante acepto despues de revisar la lectura de la IA. */
public record AplicarSugerenciasRequest(
        @NotNull @Size(max = 30) List<@NotNull Integer> etiquetaIds,
        @NotNull @Size(max = 30) List<@Valid AlergenoRequest> alergenos
) {
}
