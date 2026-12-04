---
description: Regla global inquebrantable de idioma para dominio y base de datos
trigger: glob("**/*")
---
# Idioma del Dominio: Español Estricto
1. TODAS las tablas, columnas, índices, claves foráneas y migraciones SQL (Flyway) DEBEN escribirse en español (ej. `sesiones_clase`, `fecha_inicio`).
2. TODAS las entidades JPA, sus atributos, Enums de dominio, DTOs y tipos/interfaces en TypeScript DEBEN estar en español (ej. `Reserva`, `EstadoPago`, `saldo_actual`).
3. TODAS las rutas de la API REST DEBEN estar en español (ej. `/api/v1/pistas`, `/api/v1/alumnos`).
4. EXCEPCIÓN PERMITIDA: Se usarán los sufijos técnicos estándar de Spring en inglés para los nombres de las clases (ej. `PistaController`, `AlumnoService`, `ClaseRepository`, `PagoDto`).
5. EXCEPCIÓN TÉCNICA DE AUDITORÍA: Los campos base de base de datos (id, uuid, created_at, updated_at, deleted_at, created_by, updated_by, version, email, password_hash) se mantendrán en inglés por convención de la industria y compatibilidad con frameworks de auditoría.
