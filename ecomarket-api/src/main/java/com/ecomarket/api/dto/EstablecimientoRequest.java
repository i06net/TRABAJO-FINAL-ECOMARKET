package com.ecomarket.api.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EstablecimientoRequest(
        @NotNull Integer categoriaId,

        @NotBlank
        @Pattern(regexp = "comercio|restaurante")
        String tipo,

        @NotBlank @Size(max = 150) String nombre,
        String descripcion,

        @NotBlank @Size(max = 200) String direccion,
        @Size(max = 80) String distrito,

        @DecimalMin("-90") @DecimalMax("90")
        BigDecimal latitud,

        @DecimalMin("-180") @DecimalMax("180")
        BigDecimal longitud,

        @Size(max = 30) String telefono,
        @Email @Size(max = 150) String correoContacto,

        Short rangoPrecio
) {
}
