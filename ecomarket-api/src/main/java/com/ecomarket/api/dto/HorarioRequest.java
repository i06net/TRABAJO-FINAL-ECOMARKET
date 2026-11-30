package com.ecomarket.api.dto;

import java.time.LocalTime;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record HorarioRequest(
        @NotNull @Min(1) @Max(7) Short diaSemana,
        @NotNull LocalTime horaApertura,
        @NotNull LocalTime horaCierre
) {
}
