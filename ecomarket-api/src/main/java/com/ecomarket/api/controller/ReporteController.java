package com.ecomarket.api.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.ReporteRequest;
import com.ecomarket.api.dto.RevisionReporteRequest;
import com.ecomarket.api.dto.ReporteResponse;
import com.ecomarket.api.service.ReporteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/reportes")
public class ReporteController {

    private final ReporteService reporteService;

    public ReporteController(ReporteService reporteService) {
        this.reporteService = reporteService;
    }

    @PostMapping
    public ResponseEntity<Void> registrar(@Valid @RequestBody ReporteRequest request) {
        reporteService.registrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @GetMapping
    public List<ReporteResponse> listar() {
        return reporteService.listar();
    }

    @PatchMapping("/{id}/revision")
    public ReporteResponse revisar(
            @PathVariable Integer id,
            @Valid @RequestBody RevisionReporteRequest request
    ) {
        return reporteService.revisar(id, request);
    }
}
