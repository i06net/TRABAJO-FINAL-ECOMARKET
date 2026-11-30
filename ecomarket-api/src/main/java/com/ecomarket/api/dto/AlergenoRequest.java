package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record AlergenoRequest(
        @NotNull Integer alergenoId,
        @Pattern(regexp = "contiene|puede_contener") String relacion
) {}
