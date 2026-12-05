<!-- HEADER -->
<p align="center">
  <img src="./assets/header.svg" width="100%" alt="Template for University Sports — Snowclik" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Versi%C3%B3n-v2.0.0-0B1221?style=for-the-badge&amp;labelColor=0B1221&amp;color=38BDF8" alt="Versión v2.0.0" />
  <img src="https://img.shields.io/badge/Astro-7.4-0B1221?style=for-the-badge&amp;logo=astro&amp;logoColor=FF5D01" alt="Astro 7" />
  <img src="https://img.shields.io/badge/React-19-0B1221?style=for-the-badge&amp;logo=react&amp;logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind-v4-0B1221?style=for-the-badge&amp;logo=tailwindcss&amp;logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Bun-Runtime-0B1221?style=for-the-badge&amp;logo=bun&amp;logoColor=FBF0DF" alt="Bun" />
  <img src="https://img.shields.io/badge/Convex-Realtime-0B1221?style=for-the-badge&amp;color=A78BFA" alt="Convex" />
  <img src="https://img.shields.io/badge/Vercel-Ready-0B1221?style=for-the-badge&amp;logo=vercel&amp;logoColor=F8FAFC" alt="Vercel" />
</p>

---

### ✦ Descripción

Plantilla web moderna y en tiempo real pensada para **ligas deportivas universitarias o torneos amateur**.  
Su arquitectura combina **Astro 7** para una carga estática ultrarrápida, **React 19** para la interacción reactiva, **Convex** para sincronización en vivo de marcadores y tablas, y **Clerk** para la gestión segura del panel administrativo.

---

### ✦ Capturas de Pantalla

> _Pendiente de añadir capturas de escritorio y móvil en `assets/screenshots/`._

<!--
<p align="center">
  <img src="./assets/screenshots/desktop-home.png" width="72%" alt="Vista de escritorio" />
  <img src="./assets/screenshots/mobile-home.png" width="24%" alt="Vista móvil nativa" />
</p>
-->

---

### ✦ Stack & Herramientas

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://skillicons.dev/icons?i=astro%2Creact%2Cts%2Ctailwind%2Cbun%2Cvercel&amp;perline=6&amp;theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://skillicons.dev/icons?i=astro%2Creact%2Cts%2Ctailwind%2Cbun%2Cvercel&amp;perline=6&amp;theme=light" />
    <img src="https://skillicons.dev/icons?i=astro%2Creact%2Cts%2Ctailwind%2Cbun%2Cvercel&amp;perline=6&amp;theme=dark" alt="Stack Tecnológico" />
  </picture>
</p>

---

### ✦ Características

- **Tiempo real con Convex:** Marcadores en directo, actualización instantánea de jornadas, tablas y quinielas sin recargar la página.
- **Experiencia móvil tipo app nativa:**
  - Barra de navegación flotante *Liquid Glass Dock* en dispositivos móviles y tablets (`< 1024px`).
  - Hojas deslizables (*Bottom Sheets* con `vaul`) para consultar detalles de partidos y fichas de clubes con transiciones fluidas.
  - Indicadores visuales en escudos mediante aros de estado: **verde** (victoria), **rojo** (derrota) y **ámbar** (empate).
- **Tablas y calculadora de clasificación:** Soporte para múltiples grupos (*Combos*), estado automático de clasificación (asegurado, con opciones o eliminado) y cálculo de escenarios al interactuar con la posición.
- **Quiniela estudiantil:** Pronósticos por jornada integrados con seguimiento en vivo.
- **Panel de Administración oculto (`/admin`):**
  - Control de acceso por roles (RBAC) con **Clerk** (`PUBLIC_ADMIN_EMAIL` y colaboradores con permisos granulares).
  - Marcador **En Vivo**, edición en línea de resultados y selector propio de fecha y hora en formato 12h.
- **Sistema de accesibilidad y color dinámico:** Acento global en tokens `OKLCH` (`--color-primary-*`), temas (**Claro**, **Oscuro**, **Sistema**), modo **Astigmatismo**, **Alto contraste**, filtros para daltonismo y tipografía variable **Allo**.

---

### ✦ Instalación y Uso como Plantilla

1. **Clonar el repositorio e instalar dependencias con Bun:**
   ```bash
   git clone https://github.com/Snowclik/template-for-university-sports.git
   cd template-for-university-sports
   bun install
   ```

2. **Configurar las variables de entorno** copiando `.env.example` a `.env` (nunca subas `.env` al repositorio):
   ```env
   PUBLIC_CONVEX_URL=
   CONVEX_DEPLOYMENT=
   CONVEX_DEPLOY_KEY=
   PUBLIC_CLERK_PUBLISHABLE_KEY=
   PUBLIC_ADMIN_EMAIL=
   ```

3. **Inicializar Convex y cargar los datos iniciales:**
   ```bash
   bun run convex:dev
   bun run convex:seed
   ```
   > Para adaptar los equipos, escudos y partidos a tu torneo, edita `src/data/seedData.ts` y reemplaza las imágenes en `public/logos/`.

4. **Iniciar el servidor local:**
   ```bash
   bun run dev
   ```
   Disponible en `http://localhost:4792`.

---

### ✦ Scripts

| Comando | Descripción |
| :--- | :--- |
| `bun run dev` | Inicia el servidor de desarrollo de Astro en el puerto `4792`. |
| `bun run check` | Ejecuta `astro check` para validar tipos TypeScript y archivos `.astro`. |
| `bun run build` | Compila el sitio estático de producción en `dist/`. |
| `bun run preview` | Previsualiza la compilación local en el puerto `4793`. |
| `bun run convex:dev` | Sincroniza el esquema y funciones de Convex en desarrollo. |
| `bun run convex:deploy` | Despliega Convex a producción. |
| `bun run convex:seed` | Ejecuta `seed:seedAll` para poblar la base de datos. |

---

### ✦ Despliegue en Vercel

El proyecto incluye `vercel.json` preconfigurado para **Astro + Bun**:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "astro",
  "installCommand": "bun install",
  "buildCommand": "bun run build"
}
```

En **Vercel → Project Settings → Environment Variables**, añade `PUBLIC_CONVEX_URL`, `CONVEX_DEPLOY_KEY`, `PUBLIC_CLERK_PUBLISHABLE_KEY` y `PUBLIC_ADMIN_EMAIL`. Si migras un proyecto anterior de Vite, cambia el **Framework Preset** a **Astro** y el **Output Directory** a `dist`.

---

### ✦ Estructura del Proyecto

```text
├── assets/                 # Cabecera, pie de página y capturas del README
├── convex/                 # Esquema, queries, mutations y seed de Convex
├── public/                 # Favicon SVG y escudos de equipos (logos/)
├── src/
│   ├── components/         # AdminPanel, Auth (Clerk), HomeHub, Matches, Standings, UI
│   ├── data/               # Datos iniciales de plantilla (seedData.ts)
│   ├── layouts/            # BaseLayout con Dock móvil y navegación de escritorio
│   ├── lib/                # RBAC, calculadora de clasificación y LeagueProvider
│   ├── pages/              # /, /matches, /standings, /quiniela, /admin
│   └── styles/             # Tailwind CSS v4 y tokens OKLCH dinámicos
├── .env.example            # Plantilla limpia de variables de entorno
├── astro.config.mjs        # Configuración de Astro (React + Tailwind)
├── package.json            # Dependencias y scripts con Bun (v2.0.0)
└── vercel.json             # Configuración de despliegue para Vercel
```

---

### ✦ Repositorio y Licencia

- **Repositorio:** [Snowclik/template-for-university-sports](https://github.com/Snowclik/template-for-university-sports)
- **Licencia:** Plantilla abierta para uso educativo, comunitario y deportivo.

<!-- FOOTER -->
<p align="center">
  <img src="./assets/footer.svg" width="100%" alt="Snowclik — template-for-university-sports" />
</p>
