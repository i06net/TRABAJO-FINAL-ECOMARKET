package com.ecomarket.api.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.MenuPlatoRequest;
import com.ecomarket.api.dto.MenuRequest;
import com.ecomarket.api.dto.PublicacionRequest;
import com.ecomarket.api.dto.PublicacionResponse;
import com.ecomarket.api.service.CatalogoService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/catalogo")
public class CatalogoController {

    private final CatalogoService catalogoService;

    public CatalogoController(CatalogoService catalogoService) {
        this.catalogoService = catalogoService;
    }

    @GetMapping("/publicaciones")
    public List<PublicacionResponse> publicaciones() {
        return catalogoService.publicadas();
    }

    @PostMapping("/publicaciones")
    public ResponseEntity<PublicacionResponse> registrar(
            @Valid @RequestBody PublicacionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(catalogoService.registrar(request));
    }

    @PutMapping("/publicaciones/{id}")
    public PublicacionResponse actualizar(
            @PathVariable Integer id,
            @Valid @RequestBody PublicacionRequest request
    ) {
        return catalogoService.actualizar(id, request);
    }

    @PatchMapping("/publicaciones/{id}/ocultar")
    public ResponseEntity<Void> ocultar(@PathVariable Integer id) {
        catalogoService.ocultar(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/menus")
    public ResponseEntity<Map<String, Integer>> registrarMenu(
            @Valid @RequestBody MenuRequest request
    ) {
        Integer id = catalogoService.registrarMenu(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("id", id));
    }

    @PostMapping("/menus/platos")
    public ResponseEntity<Void> asociarPlato(
            @Valid @RequestBody MenuPlatoRequest request
    ) {
        catalogoService.asociarPlato(request);
        return ResponseEntity.noContent().build();
    }
}
