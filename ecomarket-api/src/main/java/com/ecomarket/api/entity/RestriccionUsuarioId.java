package com.ecomarket.api.entity;

import java.io.Serializable;
import java.util.Objects;

public class RestriccionUsuarioId implements Serializable {
    private Integer usuario;
    private Integer alergeno;

    public RestriccionUsuarioId() {}

    @Override
    public boolean equals(Object objeto) {
        if (this == objeto) return true;
        if (!(objeto instanceof RestriccionUsuarioId otro)) return false;
        return Objects.equals(usuario, otro.usuario) && Objects.equals(alergeno, otro.alergeno);
    }

    @Override
    public int hashCode() {
        return Objects.hash(usuario, alergeno);
    }
}
