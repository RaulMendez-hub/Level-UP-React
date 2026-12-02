import '@testing-library/jest-dom/vitest';


import { afterEach, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { prepararTienda } from "./datosPrueba";


// Antes de cada prueba la tienda queda con el catálogo de prueba cargado y el carro vacío.
beforeEach(() => {
  prepararTienda();
});

afterEach(() => {
  cleanup();
});
