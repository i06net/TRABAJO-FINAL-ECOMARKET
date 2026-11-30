package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record RestriccionRequest(
        @NotNull Integer alergenoId,
        @Pattern(regexp = "alergia|intolerancia") String tipo
) {}
