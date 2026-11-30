package com.ecomarket.api.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.EstablecimientoRequest;
import com.ecomarket.api.dto.EstablecimientoResponse;
import com.ecomarket.api.dto.HorarioRequest;
import com.ecomarket.api.dto.HorarioResponse;
import com.ecomarket.api.dto.RevisionEstablecimientoRequest;
import com.ecomarket.api.service.EstablecimientoService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/establecimientos")
public class EstablecimientoController {

    private final EstablecimientoService establecimientoService;

    public EstablecimientoController(EstablecimientoService establecimientoService) {
        this.establecimientoService = establecimientoService;
    }

    @GetMapping
    public List<EstablecimientoResponse> listar(
            @RequestParam(required = false) String distrito
    ) {
        return establecimientoService.publicos(distrito);
    }

    @GetMapping("/propios")
    public List<EstablecimientoResponse> propios() {
        return establecimientoService.propios();
    }

    @GetMapping("/{id}")
    public EstablecimientoResponse buscar(@PathVariable Integer id) {
        return establecimientoService.buscarPublico(id);
    }

    @PostMapping
    public ResponseEntity<EstablecimientoResponse> registrar(
            @Valid @RequestBody EstablecimientoRequest request
    ) {
        EstablecimientoResponse respuesta = establecimientoService.registrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(respuesta);
    }

    @PutMapping("/{id}")
    public EstablecimientoResponse actualizar(
            @PathVariable Integer id,
            @Valid @RequestBody EstablecimientoRequest request
    ) {
        return establecimientoService.actualizar(id, request);
    }

    @PatchMapping("/{id}/revision")
    public EstablecimientoResponse revisar(
            @PathVariable Integer id,
            @Valid @RequestBody RevisionEstablecimientoRequest request
    ) {
        return establecimientoService.revisar(id, request);
    }

    @GetMapping("/{id}/horarios")
    public List<HorarioResponse> horarios(@PathVariable Integer id) {
        return establecimientoService.horarios(id);
    }

    @DeleteMapping("/{id}/horarios/{dia}")
    public ResponseEntity<Void> quitarHorario(@PathVariable Integer id, @PathVariable Short dia) {
        establecimientoService.quitarHorario(id, dia);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/horarios")
    public ResponseEntity<Void> guardarHorario(
            @PathVariable Integer id,
            @Valid @RequestBody HorarioRequest request
    ) {
        establecimientoService.guardarHorario(id, request);
        return ResponseEntity.noContent().build();
    }
}
