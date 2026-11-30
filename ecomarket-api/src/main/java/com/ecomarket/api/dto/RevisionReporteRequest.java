package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record RevisionReporteRequest(
        @NotBlank @Pattern(regexp = "abierto|en_revision|resuelto|descartado") String estado,
        @Pattern(regexp = "pedir_correccion|descartar|ocultar") String accion,
        String comentario
) {}
