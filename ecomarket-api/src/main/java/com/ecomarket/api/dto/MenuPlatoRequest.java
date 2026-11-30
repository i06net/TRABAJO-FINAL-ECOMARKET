package com.ecomarket.api.dto;

import jakarta.validation.constraints.NotNull;

public record MenuPlatoRequest(
        @NotNull Integer menuId,
        @NotNull Integer publicacionId
) {}
