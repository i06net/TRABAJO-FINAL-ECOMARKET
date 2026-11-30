package com.ecomarket.api.dto;

import java.math.BigDecimal;

public record ResumenResenas(
        BigDecimal promedio,
        long total
) {
    public static final ResumenResenas VACIO = new ResumenResenas(null, 0);
}
