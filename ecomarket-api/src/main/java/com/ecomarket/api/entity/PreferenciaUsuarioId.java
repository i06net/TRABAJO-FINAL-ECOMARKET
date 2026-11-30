package com.ecomarket.api.entity;

import java.io.Serializable;
import java.util.Objects;

public class PreferenciaUsuarioId implements Serializable {
    private Integer usuario;
    private Integer etiqueta;

    public PreferenciaUsuarioId() {}

    @Override
    public boolean equals(Object objeto) {
        if (this == objeto) return true;
        if (!(objeto instanceof PreferenciaUsuarioId otro)) return false;
        return Objects.equals(usuario, otro.usuario) && Objects.equals(etiqueta, otro.etiqueta);
    }

    @Override
    public int hashCode() {
        return Objects.hash(usuario, etiqueta);
    }
}
