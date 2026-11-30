package com.ecomarket.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Imagen;

@Repository
public interface ImagenRepository extends JpaRepository<Imagen, Integer> {

    List<Imagen> findByEstablecimiento_IdOrderByIdAsc(Integer establecimientoId);

    List<Imagen> findByEstablecimiento_IdInAndPrincipalTrue(List<Integer> establecimientoIds);

    List<Imagen> findByPublicacion_IdOrderByIdAsc(Integer publicacionId);

    List<Imagen> findByPublicacion_IdInAndPrincipalTrue(List<Integer> publicacionIds);
}
