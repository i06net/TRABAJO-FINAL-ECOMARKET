package com.ecomarket.api.dto;

import java.math.BigDecimal;

/** momento: desayuno, almuerzo o cena. */
public record PlanComidaItem(
        String momento,
        Integer publicacionId,
        String nombre,
        String establecimiento,
        BigDecimal precio,
        BigDecimal calorias
) {
}
