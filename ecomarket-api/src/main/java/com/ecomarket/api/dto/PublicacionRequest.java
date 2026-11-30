package com.ecomarket.api.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PublicacionRequest(
        @NotNull Integer establecimientoId,
        @NotNull Integer categoriaId,
        @NotBlank @Size(max = 150) String nombre,
        String descripcion,
        String ingredientes,
        @Size(max = 80) String presentacion,
        @DecimalMin("0") BigDecimal precio,
        boolean disponible,
        @Pattern(regexp = "borrador|publicada|oculta|archivada") String estado,
        @Pattern(regexp = "porcion|100g|100ml") String baseNutricional,
        @DecimalMin("0") BigDecimal calorias,
        @DecimalMin("0") BigDecimal proteinas,
        @DecimalMin("0") BigDecimal carbohidratos,
        @DecimalMin("0") BigDecimal azucares,
        @DecimalMin("0") BigDecimal grasas,
        @DecimalMin("0") BigDecimal fibra,
        @DecimalMin("0") BigDecimal sodio
) {}
