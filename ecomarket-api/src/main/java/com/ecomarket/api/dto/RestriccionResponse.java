package com.ecomarket.api.dto;

public record RestriccionResponse(
        Integer alergenoId,
        String nombre,
        String tipo
) {
}
