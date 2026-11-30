package com.ecomarket.api.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.EstablecimientoResponse;
import com.ecomarket.api.dto.EventoVistaRequest;
import com.ecomarket.api.dto.PanelEstadisticasResponse;
import com.ecomarket.api.service.MapaEstadisticasService;
import com.ecomarket.api.service.PanelEstadisticasService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class MapaEstadisticasController {

    private final MapaEstadisticasService service;
    private final PanelEstadisticasService panelService;

    public MapaEstadisticasController(MapaEstadisticasService service, PanelEstadisticasService panelService) {
        this.service = service;
        this.panelService = panelService;
    }

    @GetMapping("/mapa/establecimientos")
    public List<EstablecimientoResponse> cercanos(
            @RequestParam(required = false) BigDecimal latitud,
            @RequestParam(required = false) BigDecimal longitud,
            @RequestParam(defaultValue = "5") double radioKm,
            @RequestParam(required = false) String distrito
    ) {
        return service.cercanos(latitud, longitud, radioKm, distrito);
    }

    @PostMapping("/estadisticas/vistas")
    public ResponseEntity<Void> registrarVista(
            @Valid @RequestBody EventoVistaRequest request
    ) {
        service.registrarVista(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/estadisticas/negocio")
    public PanelEstadisticasResponse panelNegocio(
            @RequestParam Integer establecimientoId,
            @RequestParam(defaultValue = "30") int dias
    ) {
        return panelService.negocio(establecimientoId, dias);
    }

    @GetMapping("/estadisticas/plataforma")
    public PanelEstadisticasResponse panelPlataforma(@RequestParam(defaultValue = "30") int dias) {
        return panelService.plataforma(dias);
    }

    @GetMapping("/estadisticas")
    public Map<String, Object> estadisticas(
            @RequestParam(required = false) Integer establecimientoId,
            @RequestParam(required = false) Integer publicacionId
    ) {
        return service.estadisticas(establecimientoId, publicacionId);
    }
}
