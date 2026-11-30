package com.ecomarket.api.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.AplicarSugerenciasRequest;
import com.ecomarket.api.dto.LecturaEtiquetaRequest;
import com.ecomarket.api.dto.LecturaEtiquetaResponse;
import com.ecomarket.api.dto.PlanSemanalResponse;
import com.ecomarket.api.dto.RecomendacionResponse;
import com.ecomarket.api.dto.RevisionEtiquetaRequest;
import com.ecomarket.api.service.IaService;
import com.ecomarket.api.service.LecturaEtiquetaService;
import com.ecomarket.api.service.PlanComidaService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/ia")
public class IaController {

    private final IaService iaService;
    private final LecturaEtiquetaService lecturaEtiquetaService;
    private final PlanComidaService planComidaService;

    public IaController(
            IaService iaService,
            LecturaEtiquetaService lecturaEtiquetaService,
            PlanComidaService planComidaService
    ) {
        this.iaService = iaService;
        this.lecturaEtiquetaService = lecturaEtiquetaService;
        this.planComidaService = planComidaService;
    }

    @PostMapping("/publicaciones/{id}/sugerencias")
    public ResponseEntity<Void> generarSugerencias(@PathVariable Integer id) {
        iaService.generarSugerencias(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/publicaciones/{id}/sugerencias")
    public ResponseEntity<Void> revisarSugerencia(
            @PathVariable Integer id,
            @Valid @RequestBody RevisionEtiquetaRequest request
    ) {
        iaService.revisarSugerencia(id, request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/etiquetas/lectura")
    public LecturaEtiquetaResponse leerEtiqueta(@Valid @RequestBody LecturaEtiquetaRequest request) {
        return lecturaEtiquetaService.leer(request);
    }

    @PostMapping("/publicaciones/{id}/aplicar")
    public ResponseEntity<Void> aplicarSugerencias(
            @PathVariable Integer id,
            @Valid @RequestBody AplicarSugerenciasRequest request
    ) {
        lecturaEtiquetaService.aplicar(id, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/plan-semanal")
    public ResponseEntity<PlanSemanalResponse> ultimoPlan() {
        PlanSemanalResponse plan = planComidaService.ultimo();
        return plan == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(plan);
    }

    @PostMapping("/plan-semanal")
    public PlanSemanalResponse generarPlan() {
        return planComidaService.generar();
    }

    @GetMapping("/recomendaciones")
    public List<RecomendacionResponse> recomendar() {
        return iaService.recomendar();
    }

    @PatchMapping("/recomendaciones/{id}/valoracion")
    public RecomendacionResponse valorar(
            @PathVariable Integer id,
            @RequestBody Map<String, String> request
    ) {
        return iaService.valorar(id, request.get("valoracion"));
    }
}
