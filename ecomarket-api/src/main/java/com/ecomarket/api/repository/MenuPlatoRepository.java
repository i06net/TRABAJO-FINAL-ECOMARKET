package com.ecomarket.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.MenuPlato;
import com.ecomarket.api.entity.MenuPlatoId;

@Repository
public interface MenuPlatoRepository extends JpaRepository<MenuPlato, MenuPlatoId> {
}
