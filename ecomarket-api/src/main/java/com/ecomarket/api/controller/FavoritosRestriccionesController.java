package com.ecomarket.api.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.AlergenoRequest;
import com.ecomarket.api.dto.FavoritoRequest;
import com.ecomarket.api.dto.FavoritoResponse;
import com.ecomarket.api.dto.RestriccionRequest;
import com.ecomarket.api.service.FavoritosRestriccionesService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class FavoritosRestriccionesController {

    private final FavoritosRestriccionesService service;

    public FavoritosRestriccionesController(FavoritosRestriccionesService service) {
        this.service = service;
    }

    @GetMapping("/favoritos")
    public List<FavoritoResponse> listarFavoritos() {
        return service.listarFavoritos();
    }

    @PostMapping("/favoritos")
    public ResponseEntity<Void> guardarFavorito(
            @Valid @RequestBody FavoritoRequest request
    ) {
        service.guardarFavorito(request);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/favoritos/{id}")
    public ResponseEntity<Void> quitarFavorito(@PathVariable Integer id) {
        service.quitarFavorito(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/restricciones")
    public ResponseEntity<Void> guardarRestriccion(
            @Valid @RequestBody RestriccionRequest request
    ) {
        service.guardarRestriccion(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/catalogo/publicaciones/{id}/alergenos")
    public ResponseEntity<Void> declararAlergeno(
            @PathVariable Integer id,
            @Valid @RequestBody AlergenoRequest request
    ) {
        service.declararAlergeno(id, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/catalogo/publicaciones/{id}/compatible")
    public Map<String, Boolean> verificarCompatibilidad(@PathVariable Integer id) {
        return Map.of("compatible", service.compatible(id));
    }
}
