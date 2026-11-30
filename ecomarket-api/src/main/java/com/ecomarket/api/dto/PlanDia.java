package com.ecomarket.api.dto;

import java.util.List;

public record PlanDia(
        int dia,
        String nombreDia,
        List<PlanComidaItem> comidas,
        String nota
) {
}
