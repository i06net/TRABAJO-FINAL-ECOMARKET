package com.ecomarket.api.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Usuario;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {

    Optional<Usuario> findByCorreoIgnoreCase(String correo);

    boolean existsByCorreoIgnoreCase(String correo);


    @org.springframework.data.jpa.repository.Query("select u.rol, count(u) from Usuario u group by u.rol")
    java.util.List<Object[]> contarPorRol();
}
