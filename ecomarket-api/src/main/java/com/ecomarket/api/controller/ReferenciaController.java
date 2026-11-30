package com.ecomarket.api.controller;

import java.util.Comparator;
import java.util.List;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.OpcionResponse;
import com.ecomarket.api.repository.AlergenoRepository;
import com.ecomarket.api.repository.EtiquetaActivaRepository;

/** Catalogos de referencia publicos para filtros y formularios. */
@RestController
@RequestMapping("/api")
public class ReferenciaController {

    private final AlergenoRepository alergenoRepository;
    private final EtiquetaActivaRepository etiquetaRepository;

    public ReferenciaController(
            AlergenoRepository alergenoRepository,
            EtiquetaActivaRepository etiquetaRepository
    ) {
        this.alergenoRepository = alergenoRepository;
        this.etiquetaRepository = etiquetaRepository;
    }

    @GetMapping("/alergenos")
    @Transactional(readOnly = true)
    public List<OpcionResponse> alergenos() {
        return alergenoRepository.findAll().stream()
                .map(item -> new OpcionResponse(item.getId(), item.getNombre()))
                .sorted(Comparator.comparing(OpcionResponse::nombre))
                .toList();
    }

    @GetMapping("/etiquetas")
    @Transactional(readOnly = true)
    public List<OpcionResponse> etiquetas() {
        return etiquetaRepository.findByActivaTrue().stream()
                .map(item -> new OpcionResponse(item.getId(), item.getNombre()))
                .sorted(Comparator.comparing(OpcionResponse::nombre))
                .toList();
    }
}
