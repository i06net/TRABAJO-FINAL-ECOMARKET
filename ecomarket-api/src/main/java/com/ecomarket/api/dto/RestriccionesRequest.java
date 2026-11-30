package com.ecomarket.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record RestriccionesRequest(
        @NotNull @Size(max = 50) List<@Valid RestriccionRequest> restricciones
) {
}
