package com.ecomarket.api.dto;

import java.time.LocalDate;

public record SerieDia(
        LocalDate fecha,
        long visitas
) {
}
