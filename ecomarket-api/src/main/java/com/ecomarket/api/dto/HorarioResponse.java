package com.ecomarket.api.dto;

import java.time.LocalTime;

public record HorarioResponse(
        Short diaSemana,
        LocalTime horaApertura,
        LocalTime horaCierre
) {
}
