package com.ecomarket.api.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record PlanSemanalResponse(
        Integer id,
        LocalDate semanaInicio,
        String origen,
        LocalDateTime fechaGeneracion,
        List<PlanDia> dias,
        String aviso
) {
}
