---
name: hexagonal-architecture
description: >-
  Guides implementation of Ports and Adapters (Hexagonal Architecture), separating
  pure domain models, application use cases, and infrastructure adapters.
---

# Hexagonal Architecture (Ports and Adapters)

## Propósito
Preservar la independencia del dominio de negocio frente a detalles tecnológicos (NestJS, ORMs, HTTP, pasarelas de pago, bases de datos), facilitando pruebas unitarias sin mocks complejos de frameworks y permitiendo el reemplazo de infraestructura sin alterar la lógica de suscripciones.

## Cuándo Utilizar Este Skill
- Al diseñar un nuevo caso de uso o agregar lógica de negocio.
- Al definir contratos entre capas (`domain/ports/`).
- Al crear adaptadores para PostgreSQL, Treli, Mercado Pago o transportadoras.

## Pasos Concretos de Ejecución
1. **Modelar en el Dominio (`domain/`):**
   - Escribir las entidades y agregados como clases TypeScript puras con métodos de negocio que encapsulan invariantes (ej: `subscription.renew()`, `subscription.pause()`).
   - Crear Value Objects inmutables con validación en constructor (ej: `Money.create(amount, currency)`).
2. **Definir los Puertos en el Dominio (`domain/ports/`):**
   - **Puertos de Entrada (Inbound):** Interfaces de casos de uso (e.g. `CreateSubscriptionUseCasePort`).
   - **Puertos de Salida (Outbound):** Interfaces para persistencia y servicios externos (e.g. `SubscriptionRepositoryPort`, `PaymentGatewayPort`).
3. **Implementar los Casos de Uso (`application/use-cases/`):**
   - Coordinar el flujo: cargar agregados desde el repositorio, invocar métodos del dominio, persistir el agregado modificado y emitir eventos de dominio.
4. **Implementar Adaptadores de Infraestructura (`infrastructure/adapters/`):**
   - **Primarios:** Controladores NestJS que reciben peticiones HTTP, validan DTOs e invocan casos de uso.
   - **Secundarios:** Repositorios TypeORM o clientes HTTP de Treli/Mercado Pago que implementan los puertos de salida definidos en el dominio.

## Restricciones y Errores a Evitar
- **Regla de Oro:** La capa de Dominio no conoce a nadie. No puede contener `@Injectable()`, `@Entity()`, `@Column()`, `@Controller()` ni llamadas a librerías de red/BD.
- No filtrar excepciones de base de datos directamente al cliente; mapearlas en infraestructura a excepciones de dominio o HTTP estándar.
- No poner lógica de cálculo comercial dentro de controladores NestJS ni en consultas SQL complejas de repositorios si pertenecen a la lógica del agregado.

## Checklist de Calidad
- [ ] La carpeta `domain/` no contiene imports de paquetes externos ni de `@nestjs/*`.
- [ ] Cada puerto secundario está respaldado por al menos una implementación concreta en `infrastructure/`.
- [ ] Existen mappers explícitos entre el modelo de persistencia y el modelo de dominio.
- [ ] Los casos de uso son testeables con repositorios simulados en memoria sin inicializar NestJS.

## Criterios Verificables de Finalización
- Pruebas unitarias de casos de uso ejecutables sin dependencias de base de datos ni contenedor de NestJS.
- Verificación de límites de módulos y dependencias limpias.

## Referencias Locales
- Reglas de arquitectura: [.agents/rules/hexagonal-boundaries.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/hexagonal-boundaries.md)
