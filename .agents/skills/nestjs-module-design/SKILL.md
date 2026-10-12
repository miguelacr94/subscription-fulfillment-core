---
name: nestjs-module-design
description: >-
  Designs and structures modular NestJS modules following dependency injection,
  hexagonal architecture, custom provider tokens, and decoupled domain logic.
---

# NestJS Module Design

## Propósito
Guiar el diseño e implementación de módulos NestJS en el backend de Procode, asegurando alta cohesión, bajo acoplamiento, inversión de dependencias limpia y configuración modular.

## Cuándo Utilizar Este Skill
- Al crear un nuevo módulo funcional en `src/modules/<nombre>/`.
- Al refactorizar la inyección de dependencias para desacoplar casos de uso de implementaciones concretas.
- Al configurar proveedores dinámicos (e.g. `ConfigModule`, adaptadores de pago condicionales).

## Pasos Concretos de Ejecución
1. **Definir el Límite del Módulo:** Identificar el agregado principal y las capacidades del módulo.
2. **Crear la Estructura de Directorios:**
   - `domain/` (modelos, value objects, excepciones, puertos).
   - `application/` (casos de uso, dtos).
   - `infrastructure/` (controladores, persistencia, adaptadores).
3. **Definir Tokens de Inyección (Symbol o String):**
   - Para desacoplar los casos de uso de los repositorios y clientes externos, declarar símbolos constantes:
     ```typescript
     export const SUBSCRIPTION_REPOSITORY = Symbol('SUBSCRIPTION_REPOSITORY');
     export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');
     ```
4. **Configurar el `<Modulo>.module.ts`:**
   - Registrar los puertos con sintaxis `provide: TOKEN, useClass: Implementacion`.
   - Exportar solo los casos de uso o servicios públicos necesarios para otros módulos.
5. **Vincular en `AppModule`:** Registrar el módulo en la lista de imports raíz respetando el orden de dependencias.

## Restricciones y Errores a Evitar
- **NUNCA** inyectar repositorios de TypeORM (`@InjectRepository()`) directamente dentro de casos de uso o entidades de dominio.
- **NUNCA** importar controladores de un módulo dentro de otro módulo.
- Evitar dependencias circulares; usar `forwardRef()` solo como último recurso justificado y documentado.
- No colocar lógica de negocio en el archivo `*.module.ts`.

## Checklist de Calidad
- [ ] El módulo expone únicamente los contratos necesarios en `exports`.
- [ ] La inyección de dependencias utiliza tokens desacoplados para puertos de salida.
- [ ] Los controladores solo delegan a casos de uso y no contienen lógica transaccional.
- [ ] No existen dependencias circulares entre módulos.

## Criterios Verificables de Finalización
- `npm run build` o `npx tsc --noEmit` compila sin errores de resolución de tipos o módulos.
- El módulo se inicializa exitosamente en la suite de pruebas de integración de NestJS (`TestingModule`).

## Referencias Locales
- Reglas de arquitectura: [.agents/rules/hexagonal-boundaries.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/hexagonal-boundaries.md)
