# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

## Conexión con el backend (Spring Boot)

La tienda ya no depende solo de datos locales: consume la API REST del backend (`levelup-backend`) con `fetch`.

- Código de la conexión: `src/api/` (`http.ts` agrega el token JWT y traduce errores; `servicios.ts` tiene un objeto por recurso).
- Al abrir la app se descargan productos, eventos y noticias (`AvisoCatalogo`). Si el backend no responde, se muestra un aviso (el frontend ya no trae datos de ejemplo; todo viene de la base de datos).
- Login y registro devuelven un token JWT que se guarda con la sesión (`src/js/sesion.ts`) y se envía en cada llamada.
- Vistas por rol: **administrador** (panel, pedidos, tienda), **vendedor** (solo productos y pedidos, en modo consulta) y **cliente** (solo la tienda).

Para probar todo junto:

```bash
# 1) en levelup-backend: docker compose up -d && mvn spring-boot:run   (http://localhost:8080)
# 2) en este proyecto:
npm install
npm run dev        # http://localhost:5173 — Vite reenvía /api a localhost:8080
npm test           # pruebas (la API se simula; no necesitan el backend)
```

Usuarios de prueba (los crea el backend): `admin@levelup.cl` / `admin1234`, `vendedor@levelup.cl` / `vendedor1234`, `cliente@levelup.cl` / `cliente1234`.
Para apuntar a otro servidor, copiar `.env.example` a `.env` y completar `VITE_API_URL`.
