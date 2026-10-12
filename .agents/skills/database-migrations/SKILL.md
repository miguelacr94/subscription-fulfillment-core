---
name: database-migrations
description: >-
  Creates, validates, tests, and executes deterministic PostgreSQL migrations with
  safe rollback procedures, data preservation, and zero data-loss guarantees.
---

# Database Migrations Management

## Propósito
Administrar de forma determinista y segura la evolución del esquema de la base de datos PostgreSQL mediante migraciones versionadas con scripts reversibles (`up` y `down`), protegiendo datos existentes en producción.

## Cuándo Utilizar Este Skill
- Al modificar tablas, añadir columnas, alterar tipos o modificar índices y restricciones.
- Antes de fusionar ramas que alteren el esquema de base de datos.
- Al preparar despliegues en entornos de staging o producción.

## Pasos Concretos de Ejecución
1. **Generar Archivo de Migración:**
   - Crear un archivo con timestamp y descripción semántica clara (ej: `20261012150000-create-subscriptions-and-fulfillment.ts` o `.sql`).
2. **Escribir Método `up()` y `down()` Simétricos:**
   - La migración `up()` aplica los cambios de forma idempotente o dentro de una transacción.
   - La migración `down()` debe revertir con exactitud el estado anterior sin dejar secuelas.
3. **Manejar Migraciones Seguras (Zero Downtime):**
   - Para añadir columnas con valor por defecto en tablas grandes, evitar bloqueos de tabla prolongados.
   - Para columnas `NOT NULL`, primero añadir la columna nullable, poblar datos y luego aplicar la restricción.
4. **Probar Migración y Reversión en Local:**
   - Ejecutar `migration:run`.
   - Ejecutar `migration:revert` para asegurar que el `down` funciona sin errores.
   - Volver a ejecutar `migration:run`.

## Restricciones y Errores a Evitar
- **ESTRICTAMENTE PROHIBIDO:** Modificar archivos de migración que ya hayan sido ejecutados o compartidos en ramas principales. Cualquier ajuste posterior debe ser una nueva migración.
- **PROHIBIDO:** Operaciones destructivas (`DROP TABLE`, `DROP COLUMN`) sin un plan documentado de deprecación en fases y respaldo previo.
- Nunca confiar en `synchronize: true` de TypeORM en producción; debe ser `false` de manera permanente.

## Checklist de Calidad
- [ ] La migración incluye tanto `up` como `down` comprobados.
- [ ] No utiliza comandos destructivos irreversibles.
- [ ] Está envuelta en una transacción de base de datos.
- [ ] Se probó el ciclo completo: `up` -> `down` -> `up`.

## Criterios Verificables de Finalización
- Ejecución exitosa de los comandos de migración contra una base de datos PostgreSQL real (o contenedor Docker).
- Comprobación en `schema_migrations` del registro de la nueva versión.
