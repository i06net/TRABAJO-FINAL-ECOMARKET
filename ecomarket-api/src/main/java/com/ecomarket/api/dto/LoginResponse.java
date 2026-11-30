package com.ecomarket.api.dto;

public record LoginResponse(
        String token,
        UsuarioResponse usuario
) {
}
