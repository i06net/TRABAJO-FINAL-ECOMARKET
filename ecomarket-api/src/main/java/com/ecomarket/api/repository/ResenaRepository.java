package com.ecomarket.api.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Resena;

@Repository
public interface ResenaRepository extends JpaRepository<Resena, Integer> {

    List<Resena> findByEstablecimiento_IdOrderByFechaDesc(Integer establecimientoId);

    List<Resena> findByPublicacion_IdOrderByFechaDesc(Integer publicacionId);

    Optional<Resena> findByUsuario_IdAndEstablecimiento_Id(Integer usuarioId, Integer establecimientoId);

    Optional<Resena> findByUsuario_IdAndPublicacion_Id(Integer usuarioId, Integer publicacionId);

    /** Filas: [establecimientoId, promedio, total]. */
    @Query("""
            select r.establecimiento.id, avg(r.calificacion), count(r)
            from Resena r
            where r.establecimiento.id in :ids
            group by r.establecimiento.id
            """)
    List<Object[]> resumenPorEstablecimiento(@Param("ids") List<Integer> ids);

    /** Filas: [publicacionId, promedio, total]. */
    @Query("""
            select r.publicacion.id, avg(r.calificacion), count(r)
            from Resena r
            where r.publicacion.id in :ids
            group by r.publicacion.id
            """)
    List<Object[]> resumenPorPublicacion(@Param("ids") List<Integer> ids);
}
