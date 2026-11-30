package com.ecomarket.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.RestriccionUsuario;
import com.ecomarket.api.entity.RestriccionUsuarioId;

@Repository
public interface RestriccionUsuarioRepository
        extends JpaRepository<RestriccionUsuario, RestriccionUsuarioId> {
    List<RestriccionUsuario> findByUsuarioId(Integer usuarioId);


    void deleteByUsuarioId(Integer usuarioId);
}
