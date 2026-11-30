package com.ecomarket.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Publicacion;

@Repository
public interface PublicacionRepository extends JpaRepository<Publicacion, Integer> {
    List<Publicacion> findByEstablecimientoIdOrderByNombreAsc(Integer establecimientoId);
    List<Publicacion> findByEstadoAndDisponibleTrueOrderByNombreAsc(String estado);
}
