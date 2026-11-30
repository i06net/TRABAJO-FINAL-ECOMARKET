package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record RevisionEtiquetaRequest(
        @NotNull Integer etiquetaId,
        @NotBlank @Pattern(regexp = "confirmada|rechazada") String estado
) {}
