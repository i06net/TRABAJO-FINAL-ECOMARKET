package com.ecomarket.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Menu;

@Repository
public interface MenuRepository extends JpaRepository<Menu, Integer> {
    List<Menu> findByEstablecimientoIdOrderByNombreAsc(Integer establecimientoId);
}
