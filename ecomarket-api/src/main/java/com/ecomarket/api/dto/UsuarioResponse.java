package com.ecomarket.api.dto;

public record UsuarioResponse(
        Integer id,
        String nombre,
        String apellidos,
        String correo,
        String rol,
        String estado
) {
}
