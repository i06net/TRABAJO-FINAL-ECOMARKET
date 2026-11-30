package com.ecomarket.api.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.ActualizarPerfilRequest;
import com.ecomarket.api.dto.CambioContrasenaRequest;
import com.ecomarket.api.dto.FotoPerfilRequest;
import com.ecomarket.api.dto.OpcionResponse;
import com.ecomarket.api.dto.PerfilResponse;
import com.ecomarket.api.dto.PreferenciasRequest;
import com.ecomarket.api.dto.RestriccionResponse;
import com.ecomarket.api.dto.RestriccionesRequest;
import com.ecomarket.api.service.PerfilService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/perfil")
public class PerfilController {

    private final PerfilService perfilService;

    public PerfilController(PerfilService perfilService) {
        this.perfilService = perfilService;
    }

    @GetMapping
    public PerfilResponse obtener() {
        return perfilService.obtener();
    }

    @PutMapping
    public PerfilResponse actualizar(@Valid @RequestBody ActualizarPerfilRequest request) {
        return perfilService.actualizar(request);
    }

    @PutMapping("/contrasena")
    public ResponseEntity<Void> cambiarContrasena(@Valid @RequestBody CambioContrasenaRequest request) {
        perfilService.cambiarContrasena(request);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/foto")
    public PerfilResponse guardarFoto(@Valid @RequestBody FotoPerfilRequest request) {
        return perfilService.guardarFoto(request.foto());
    }

    @DeleteMapping("/foto")
    public PerfilResponse quitarFoto() {
        return perfilService.quitarFoto();
    }

    @GetMapping("/restricciones")
    public List<RestriccionResponse> restricciones() {
        return perfilService.restricciones();
    }

    @PutMapping("/restricciones")
    public List<RestriccionResponse> guardarRestricciones(@Valid @RequestBody RestriccionesRequest request) {
        return perfilService.guardarRestricciones(request);
    }

    @GetMapping("/preferencias")
    public List<OpcionResponse> preferencias() {
        return perfilService.preferencias();
    }

    @PutMapping("/preferencias")
    public List<OpcionResponse> guardarPreferencias(@Valid @RequestBody PreferenciasRequest request) {
        return perfilService.guardarPreferencias(request);
    }
}
