package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record PreferenciasRequest(
        @NotNull @Size(max = 50) List<@NotNull Integer> etiquetaIds
) {
}
