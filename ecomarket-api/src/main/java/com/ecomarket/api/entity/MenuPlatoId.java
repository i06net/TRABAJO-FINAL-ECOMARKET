package com.ecomarket.api.entity;

import java.io.Serializable;
import java.util.Objects;

public class MenuPlatoId implements Serializable {
    private Integer menu;
    private Integer publicacion;

    public MenuPlatoId() {}

    public MenuPlatoId(Integer menu, Integer publicacion) {
        this.menu = menu;
        this.publicacion = publicacion;
    }

    @Override
    public boolean equals(Object objeto) {
        if (this == objeto) return true;
        if (!(objeto instanceof MenuPlatoId otro)) return false;
        return Objects.equals(menu, otro.menu) && Objects.equals(publicacion, otro.publicacion);
    }

    @Override
    public int hashCode() {
        return Objects.hash(menu, publicacion);
    }
}
