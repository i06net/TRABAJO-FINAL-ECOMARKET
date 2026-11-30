package com.ecomarket.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.PublicacionEtiqueta;
import com.ecomarket.api.entity.PublicacionEtiquetaId;

@Repository
public interface PublicacionEtiquetaRepository
        extends JpaRepository<PublicacionEtiqueta, PublicacionEtiquetaId> {

    List<PublicacionEtiqueta> findByPublicacion_IdAndEstadoOrderByEtiqueta_NombreAsc(
            Integer publicacionId,
            String estado
    );

    List<PublicacionEtiqueta> findByPublicacion_IdInAndEstado(
            List<Integer> publicacionIds,
            String estado
    );
}
