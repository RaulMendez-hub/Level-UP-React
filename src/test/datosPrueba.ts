import { resolverImagen } from '../api/imagenes'
import { productos, reiniciarBaseDeDatos, type Producto, type Usuario } from '../js/BaseDeDatos'

// Datos que usan SOLO las pruebas. La aplicación real no trae datos de ejemplo: todo viene del backend.

const PRODUCTOS_CRUDOS = [
  { id: 1, categoria: "consolas", nombre: "Playstation 5", descripcion: "Descripción de prueba de Playstation 5", precio: 799990, imagen: "ps5.webp" },
  { id: 2, categoria: "consolas", nombre: "XBOX serie X", descripcion: "Descripción de prueba de XBOX serie X", precio: 679990, imagen: "xbox.webp" },
  { id: 3, categoria: "consolas", nombre: "Nintendo Switch 2", descripcion: "Descripción de prueba de Nintendo Switch 2", precio: 549900, imagen: "switch.webp" },
  { id: 4, categoria: "consolas", nombre: "Valve Steam Deck Oled", descripcion: "Descripción de prueba de Valve Steam Deck Oled", precio: 649990, imagen: "deck.webp" },
  { id: 5, categoria: "accesorios", nombre: "Audífonos HyperX Cloud III", descripcion: "Descripción de prueba de Audífonos HyperX Cloud III", precio: 79990, imagen: "headset.webp" },
  { id: 6, categoria: "accesorios", nombre: "Teclado Mecánico Logitech G Pro X", descripcion: "Descripción de prueba de Teclado Mecánico Logitech G Pro X", precio: 99990, imagen: "teclado.webp" },
  { id: 7, categoria: "accesorios", nombre: "Micrófono HyperX QuadCast S", descripcion: "Descripción de prueba de Micrófono HyperX QuadCast S", precio: 119990, imagen: "microfono.webp" },
  { id: 8, categoria: "accesorios", nombre: "Volante Logitech G29 Driving Force", descripcion: "Descripción de prueba de Volante Logitech G29 Driving Force", precio: 249990, imagen: "volante.jpeg" },
  { id: 9, categoria: "accesorios", nombre: "Base de Enfriamiento para PS5/Xbox", descripcion: "Descripción de prueba de Base de Enfriamiento para PS5/Xbox", precio: 34990, imagen: "base-enfriamiento.webp" },
  { id: 10, categoria: "accesorios", nombre: "Mouse Logitech G502 X Plus", descripcion: "Descripción de prueba de Mouse Logitech G502 X Plus", precio: 99990, imagen: "logitech.webp" },
  { id: 11, categoria: "accesorios", nombre: "Mouse Razer DeathAdder V3 Pro", descripcion: "Descripción de prueba de Mouse Razer DeathAdder V3 Pro", precio: 149990, imagen: "razermouse.jpeg" },
  { id: 12, categoria: "accesorios", nombre: "Mousepad SteelSeries QcK Prism XL", descripcion: "Descripción de prueba de Mousepad SteelSeries QcK Prism XL", precio: 49990, imagen: "padsteed.webp" },
  { id: 13, categoria: "accesorios", nombre: "Mousepad Razer Gigantus V2 XXL", descripcion: "Descripción de prueba de Mousepad Razer Gigantus V2 XXL", precio: 29990, imagen: "padrazer.jpeg" },
  { id: 14, categoria: "computadores", nombre: "Notebook ASUS ROG Strix G16", descripcion: "Descripción de prueba de Notebook ASUS ROG Strix G16", precio: 1199990, imagen: "note-asus.jpeg" },
  { id: 15, categoria: "computadores", nombre: "PC Gamer MSI Aegis R2", descripcion: "Descripción de prueba de PC Gamer MSI Aegis R2", precio: 1449990, imagen: "computador.jpg" },
  { id: 16, categoria: "computadores", nombre: "Notebook Lenovo Legion 5 Pro", descripcion: "Descripción de prueba de Notebook Lenovo Legion 5 Pro", precio: 1299990, imagen: "legion.webp" },
  { id: 17, categoria: "computadores", nombre: "PC Gamer HYPERX Predator X", descripcion: "Descripción de prueba de PC Gamer HYPERX Predator X", precio: 2199990, imagen: "hyperpc.webp" },
  { id: 18, categoria: "sillas", nombre: "Silla Gamer Secretlab Titan Evo", descripcion: "Descripción de prueba de Silla Gamer Secretlab Titan Evo", precio: 399990, imagen: "silla.jpg" },
  { id: 19, categoria: "sillas", nombre: "Silla Gamer Corsair TC200", descripcion: "Descripción de prueba de Silla Gamer Corsair TC200", precio: 249990, imagen: "sillacorsair.webp" },
  { id: 20, categoria: "sillas", nombre: "Silla Gamer Razer Iskur", descripcion: "Descripción de prueba de Silla Gamer Razer Iskur", precio: 329990, imagen: "razer.jpeg" },
  { id: 21, categoria: "sillas", nombre: "Silla Gamer Cougar Armor One", descripcion: "Descripción de prueba de Silla Gamer Cougar Armor One", precio: 159990, imagen: "armor.png" },
  { id: 22, categoria: "juegosMesa", nombre: "Catan", descripcion: "Descripción de prueba de Catan", precio: 34990, imagen: "catran.jpeg" },
  { id: 23, categoria: "juegosMesa", nombre: "Carcassonne", descripcion: "Descripción de prueba de Carcassonne", precio: 29990, imagen: "carcassonne.webp" },
  { id: 24, categoria: "juegosMesa", nombre: "Dixit", descripcion: "Descripción de prueba de Dixit", precio: 27990, imagen: "dixit.jpeg" },
  { id: 25, categoria: "juegosMesa", nombre: "Exploding Kittens", descripcion: "Descripción de prueba de Exploding Kittens", precio: 19990, imagen: "kittens.jpeg" },
  { id: 26, categoria: "merch", nombre: "Polera Grand Theft Auto VI", descripcion: "Descripción de prueba de Polera Grand Theft Auto VI", precio: 15990, imagen: "poleragta6.webp" },
  { id: 27, categoria: "merch", nombre: "Polera PlayStation Logo Clásico", descripcion: "Descripción de prueba de Polera PlayStation Logo Clásico", precio: 13990, imagen: "poleraplay.jpeg" },
  { id: 28, categoria: "merch", nombre: "Polerón Cyberpunk 2077", descripcion: "Descripción de prueba de Polerón Cyberpunk 2077", precio: 29990, imagen: "poleroncyber.png" },
  { id: 29, categoria: "merch", nombre: "Polerón Minecraft Creeper", descripcion: "Descripción de prueba de Polerón Minecraft Creeper", precio: 27990, imagen: "poleronmine.jpeg" },
] as const

/** 29 productos de prueba (ids 1 a 29) en las 6 categorías de la tienda, con imagen real del proyecto. */
export const PRODUCTOS_PRUEBA: Producto[] = PRODUCTOS_CRUDOS.map((p) => ({
  ...p,
  imagen: resolverImagen(p.imagen),
}))

/** Una persona por rol, tal como las entrega el backend en el login. */
export const USUARIOS_PRUEBA: Record<'administrador' | 'vendedor' | 'cliente', Usuario> = {
  administrador: { id: 1, nombre: 'Administrador', email: 'admin@levelup.cl', rol: 'administrador' },
  cliente: { id: 2, nombre: 'Cliente de prueba', email: 'cliente@levelup.cl', rol: 'cliente' },
  vendedor: { id: 3, nombre: 'Vendedor', email: 'vendedor@levelup.cl', rol: 'vendedor' },
}

/** Deja la tienda como si el backend ya hubiera entregado el catálogo: catálogo cargado y carro vacío. */
export const prepararTienda = () => {
  reiniciarBaseDeDatos()
  productos.reemplazar(PRODUCTOS_PRUEBA)
}
