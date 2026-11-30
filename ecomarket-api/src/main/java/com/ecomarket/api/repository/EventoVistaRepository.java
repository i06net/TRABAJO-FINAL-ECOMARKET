package com.ecomarket.api.repository;

import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.EventoVista;

@Repository
public interface EventoVistaRepository extends JpaRepository<EventoVista, Integer> {

    long countByEstablecimientoId(Integer establecimientoId);
    long countByPublicacionId(Integer publicacionId);
    long countByFechaGreaterThanEqual(LocalDateTime desde);

    @Query("select e.origen, count(e) from EventoVista e group by e.origen")
    List<Object[]> contarPorOrigen();


    /** Visitas por dia al establecimiento y a sus publicaciones. Filas: [fecha, total]. */
    @Query(value = """
            select cast(e.fecha as date) as dia, count(*) as total
            from eventos_vista e
            left join publicaciones p on p.publicacion_id = e.publicacion_id
            where e.fecha >= :desde
              and (e.establecimiento_id = :establecimientoId or p.establecimiento_id = :establecimientoId)
            group by cast(e.fecha as date)
            order by dia
            """, nativeQuery = true)
    List<Object[]> visitasPorDiaDeEstablecimiento(
            @Param("establecimientoId") Integer establecimientoId,
            @Param("desde") LocalDateTime desde
    );

    /** Visitas por dia en toda la plataforma. Filas: [fecha, total]. */
    @Query(value = """
            select cast(e.fecha as date) as dia, count(*) as total
            from eventos_vista e
            where e.fecha >= :desde
            group by cast(e.fecha as date)
            order by dia
            """, nativeQuery = true)
    List<Object[]> visitasPorDia(@Param("desde") LocalDateTime desde);

    /** Publicaciones mas vistas de un establecimiento. Filas: [id, nombre, total]. */
    @Query(value = """
            select p.publicacion_id, p.nombre, count(*) as total
            from eventos_vista e
            join publicaciones p on p.publicacion_id = e.publicacion_id
            where e.fecha >= :desde and p.establecimiento_id = :establecimientoId
            group by p.publicacion_id, p.nombre
            order by total desc, p.nombre
            limit :limite
            """, nativeQuery = true)
    List<Object[]> publicacionesMasVistasDe(
            @Param("establecimientoId") Integer establecimientoId,
            @Param("desde") LocalDateTime desde,
            @Param("limite") int limite
    );

    /** Publicaciones mas vistas de la plataforma. Filas: [id, nombre, total]. */
    @Query(value = """
            select p.publicacion_id, p.nombre, count(*) as total
            from eventos_vista e
            join publicaciones p on p.publicacion_id = e.publicacion_id
            where e.fecha >= :desde
            group by p.publicacion_id, p.nombre
            order by total desc, p.nombre
            limit :limite
            """, nativeQuery = true)
    List<Object[]> publicacionesMasVistas(@Param("desde") LocalDateTime desde, @Param("limite") int limite);

    /** Establecimientos con mas visitas directas. Filas: [id, nombre, total]. */
    @Query(value = """
            select s.establecimiento_id, s.nombre, count(*) as total
            from eventos_vista e
            join establecimientos s on s.establecimiento_id = e.establecimiento_id
            where e.fecha >= :desde
            group by s.establecimiento_id, s.nombre
            order by total desc, s.nombre
            limit :limite
            """, nativeQuery = true)
    List<Object[]> establecimientosMasVistos(@Param("desde") LocalDateTime desde, @Param("limite") int limite);

    /** Visitas por origen en un periodo. Filas: [origen, total]. */
    @Query("select e.origen, count(e) from EventoVista e where e.fecha >= :desde group by e.origen")
    List<Object[]> contarPorOrigenDesde(@Param("desde") LocalDateTime desde);

    /** Visitas por origen al establecimiento y a sus publicaciones. Filas: [origen, total]. */
    @Query(value = """
            select e.origen, count(*) as total
            from eventos_vista e
            left join publicaciones p on p.publicacion_id = e.publicacion_id
            where e.fecha >= :desde
              and (e.establecimiento_id = :establecimientoId or p.establecimiento_id = :establecimientoId)
            group by e.origen
            """, nativeQuery = true)
    List<Object[]> contarPorOrigenDeEstablecimiento(
            @Param("establecimientoId") Integer establecimientoId,
            @Param("desde") LocalDateTime desde
    );
}
