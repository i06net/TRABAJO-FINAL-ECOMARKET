package com.ecomarket.api.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.PublicacionAlergeno;
import com.ecomarket.api.entity.PublicacionAlergenoId;

@Repository
public interface PublicacionAlergenoRepository
        extends JpaRepository<PublicacionAlergeno, PublicacionAlergenoId> {
    List<PublicacionAlergeno> findByPublicacionId(Integer publicacionId);


    @Query("select pa from PublicacionAlergeno pa join fetch pa.alergeno where pa.publicacion.id in :ids")
    List<PublicacionAlergeno> conAlergenoPorPublicaciones(@Param("ids") List<Integer> ids);
}
