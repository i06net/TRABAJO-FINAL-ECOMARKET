package com.ecomarket.api.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.ResenaRequest;
import com.ecomarket.api.dto.ResenaResponse;
import com.ecomarket.api.service.ResenaService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/resenas")
public class ResenaController {

    private final ResenaService resenaService;

    public ResenaController(ResenaService resenaService) {
        this.resenaService = resenaService;
    }

    @GetMapping
    public List<ResenaResponse> listar(
            @RequestParam(required = false) Integer establecimientoId,
            @RequestParam(required = false) Integer publicacionId
    ) {
        return resenaService.listar(establecimientoId, publicacionId);
    }

    @PostMapping
    public ResenaResponse guardar(@Valid @RequestBody ResenaRequest request) {
        return resenaService.guardar(request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Integer id) {
        resenaService.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
