---
description: Directivas obligatorias de arquitectura, diseño visual PadelSoft y estándares SPA para React 18 + TypeScript + Vite
trigger: glob("**/*.{ts,tsx}")
---
# Reglas de Arquitectura Frontend — PadelSoft (SPA)

Cualquier agente o desarrollador que modifique el frontend en `padelFront/` DEBE cumplir estrictamente las siguientes directivas:

## 1. Stack Tecnológico Obligatorio
- **Framework y Lenguaje:** React 18 + TypeScript (modo estricto) + Vite (SPA pura).
  - PROHIBIDO usar Next.js, App Router, SSR o directivas de React Server Components (`'use client'`).
- **Estilos y Sistema de Componentes:** Tailwind CSS + Shadcn UI (`tailwind-merge` y `clsx`).
- **Gestión de Estado Global:** Zustand (sesión JWT, usuario autenticado, estado de UI/tema y suplantación `SUPERADMIN`).
- **Comunicación HTTP:** Axios (mediante instancia centralizada).
- **Enrutamiento:** React Router DOM.

## 2. Diseño Visual (Identidad PadelSoft)
- **Estética:** B2B clásico, sobrio y elegante, orientado a la gestión profesional de clubes y monitores de pádel.
- **Fondos principales:** `bg-slate-50` en modo claro y `bg-slate-950` en modo oscuro.
- **Color primario:** Verde carruaje (`green-800`; estados interactivos en `green-900` / `green-700`).
- **Color de acento:** Ámbar (`amber-600`; estados interactivos en `amber-700`) para llamadas a la acción secundarias, alertas de cobro o indicadores destacados.
- **Enfoque Mobile-First:** Diseñar garantizando usabilidad óptima desde 390px para flujos rápidos a pie de pista (pasar lista y registrar cobros en el menor número de toques posible).

## 3. Layout Estructural (Responsivo)
- **Móvil (`< lg`):** Barra superior fija (`Header`) con botón de menú hamburguesa que despliega la navegación mediante un **Drawer móvil** o **Bottom Sheet**.
- **Escritorio (`>= lg`):** **Sidebar izquierdo persistente** con navegación principal, cabecera de marca PadelSoft y controles de sesión.
- Todas las estructuras envolventes de página DEBEN residir en `src/layouts/`.

## 4. Patrones de Código y Organización
- **Cero CSS externo:** PROHIBIDO crear o usar hojas/clases CSS externas personalizadas (salvo las directivas `@tailwind` y variables base requeridas por Shadcn UI en la hoja de entrada). Todo el estilado DEBE resolverse con clases utilitarias de Tailwind CSS combinadas mediante `tailwind-merge` y `clsx`.
- **Componentes de UI genéricos:** Todos los primitivos y componentes reutilizables de interfaz (botones, inputs, selects, tablas, modales, cards, badges, drawers, etc.) DEBEN extraerse a `src/components/ui/`.
- **Diálogos de confirmación estandarizados:** PROHIBIDO usar `window.confirm()`, `window.alert()` o diálogos ad-hoc inline; toda confirmación de borrado o acción sensible DEBE utilizar el primitivo `<ConfirmDialog />` en `src/components/ui/ConfirmDialog.tsx`.
- **Arquitectura de carpetas en `padelFront/src/`:**
  - `api/`: Configuración centralizada de Axios y contratos HTTP base.
  - `assets/`: Recursos estáticos (imágenes, iconos SVG, fuentes).
  - `components/ui/`: Componentes genéricos y reutilizables (incluyendo Shadcn UI).
  - `features/`: Módulos de negocio aislados por dominio (componentes, hooks y servicios propios).
  - `hooks/`: Custom hooks compartidos.
  - `layouts/`: Layouts estructurales (Sidebar escritorio, Drawer/Bottom Sheet móvil, layouts de autenticación).
  - `pages/`: Vistas contenedoras enlazadas por React Router DOM (sin lógica de negocio pesada).
  - `store/`: Stores globales de Zustand.
  - `utils/`: Funciones puras auxiliares (incluyendo utilidad `cn` con `clsx` + `tailwind-merge`, formateadores de fechas y moneda).
- **Clean Code e Idioma de Dominio:** Mantener componentes atómicos y legibles (< 250 líneas). Los tipos, interfaces y conceptos de negocio en TypeScript DEBEN escribirse en español (alineado con `.agents/rules/dominio-espanol.md`).

## 5. Comunicación HTTP y Seguridad
- **Instancia única obligatoria:** PROHIBIDO utilizar `fetch` nativo o instancias ad-hoc de `axios`. Toda petición al backend DEBE pasar por `apiClient` definido en `src/api/axiosConfig.ts`.
- **Autenticación JWT automática:** El interceptor de petición de `apiClient` inyecta automáticamente la cabecera `Authorization: Bearer <token>` leyendo el JWT desde Zustand / `localStorage`, y la cabecera `X-Tenant-Id` únicamente cuando un usuario `SUPERADMIN` esté suplantando a un entrenador.
- **Manejo centralizado de errores (`401` y RFC 7807):** El interceptor de respuesta DEBE capturar errores `401 Unauthorized` para invalidar la sesión local y redirigir al inicio de sesión sin provocar bucles, preservando además el formato `application/problem+json` (`ProblemDetail`: `title`, `detail`, `errores`) emitido por el backend Spring Boot.
