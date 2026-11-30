package com.ecomarket.api.dto;

/** Datos del usuario autenticado, incluida su foto de perfil guardada en la base. */
public record PerfilResponse(
        Integer id,
        String nombre,
        String apellidos,
        String correo,
        String rol,
        String estado,
        String fotoPerfil
) {
}
