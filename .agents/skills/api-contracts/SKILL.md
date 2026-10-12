---
name: api-contracts
description: >-
  Designs immutable API contracts, validated NestJS DTOs with class-validator/Zod,
  OpenAPI Swagger documentation, and backward-compatible REST interfaces.
---

# API Contracts & REST Interface Design

## Propósito
Definir contratos de API REST claros, inmutables, autovalidados y documentados con OpenAPI (Swagger), asegurando que el cliente frontend y sistemas externos interactúen con interfaces robustas y versionadas.

## Cuándo Utilizar Este Skill
- Al crear o modificar controladores HTTP REST en `src/modules/*/infrastructure/adapters/primary/`.
- Al definir DTOs de entrada (Request) y salida (Response).
- Al generar o actualizar la documentación OpenAPI/Swagger de la aplicación.

## Pasos Concretos de Ejecución
1. **Crear DTOs con Validación Estricta:**
   - Usar `class-validator` y `class-transformer`:
     ```typescript
     import { IsUUID, IsNotEmpty, IsEnum, IsPositive } from 'class-validator';
     import { ApiProperty } from '@nestjs/swagger';

     export class CreateSubscriptionDto {
       @ApiProperty({ description: 'ID del plan seleccionado', format: 'uuid' })
       @IsUUID()
       @IsNotEmpty()
       readonly planId!: string;

       @ApiProperty({ description: 'Token del método de pago provisto por la pasarela' })
       @IsNotEmpty()
       readonly paymentMethodToken!: string;
     }
     ```
2. **Habilitar `ValidationPipe` Global con Whitelist:**
   - En `main.ts`, asegurar:
     ```typescript
     app.useGlobalPipes(new ValidationPipe({
       whitelist: true,
       forbidNonWhitelisted: true,
       transform: true,
     }));
     ```
3. **Documentar Códigos de Respuesta HTTP en Controladores:**
   - `@ApiResponse({ status: 201, description: 'Suscripción creada' })`
   - `@ApiResponse({ status: 400, description: 'Datos inválidos' })`
   - `@ApiResponse({ status: 409, description: 'Conflicto de unicidad' })`
4. **Respuestas Inmutables y Sanitizadas:**
   - Nunca exponer campos internos de base de datos (`password_hash`, tokens secretos, flags internos) en los DTOs de respuesta.

## Restricciones y Errores a Evitar
- **NUNCA:** Retornar entidades completas de TypeORM directamente en los controladores.
- No permitir propiedades adicionales en requests sin validar (`whitelist: true` y `forbidNonWhitelisted: true` son obligatorios).
- No realizar cambios incompatibles hacia atrás (breaking changes) en endpoints existentes sin versionado de API (`/api/v1/`).

## Checklist de Calidad
- [ ] Todos los campos del DTO tienen decoradores de validación explícitos.
- [ ] Todos los endpoints tienen decoradores de OpenAPI `@ApiTags`, `@ApiOperation`, `@ApiResponse`.
- [ ] No se filtran datos sensibles en las respuestas JSON.
- [ ] Los DTOs tienen propiedades marcadas como `readonly`.

## Criterios Verificables de Finalización
- Swagger UI (`/api/docs`) renderiza todos los endpoints sin esquemas vacíos.
- Pruebas automatizadas validan que una petición con datos extraños retorna HTTP 400 Bad Request.
