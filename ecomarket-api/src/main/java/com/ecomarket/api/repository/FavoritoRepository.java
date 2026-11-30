package com.ecomarket.api.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Favorito;

@Repository
public interface FavoritoRepository extends JpaRepository<Favorito, Integer> {
    List<Favorito> findByUsuarioIdOrderByFechaGuardadoDesc(Integer usuarioId);
    Optional<Favorito> findByUsuarioIdAndPublicacionId(Integer usuarioId, Integer publicacionId);
    Optional<Favorito> findByUsuarioIdAndEstablecimientoId(Integer usuarioId, Integer establecimientoId);
}
