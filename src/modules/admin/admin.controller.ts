import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AdminService, AdminCustomerSummary, AdminFulfillmentSummary, PlatformMetrics } from './admin.service';
import { DispatchOrderDto } from './dtos/dispatch-order.dto';
import { CreatePeriodDto } from './dtos/create-period.dto';
import { ChangeUserRoleDto } from './dtos/change-user-role.dto';
import { ReportIncidentDto } from './dtos/report-incident.dto';
import { WarehouseOperationsService } from '@modules/fulfillment/application/services/warehouse-operations.service';
import { JwtAuthGuard } from '@core/infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@core/infrastructure/auth/guards/roles.guard';
import { Roles } from '@core/infrastructure/auth/decorators/roles.decorator';
import { UserRole } from '@core/infrastructure/auth/roles.enum';

@ApiTags('Admin Operations & Governance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly warehouseService: WarehouseOperationsService,
  ) {}

  // ==========================================
  // OPERACIONES PARA ADMIN Y SUPERADMIN
  // ==========================================

  @Get('customers')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Listar clientes y resumen de suscripciones (Requiere ADMIN o SUPERADMIN)' })
  @ApiResponse({ status: 200, description: 'Listado de clientes obtenido exitosamente' })
  @ApiResponse({ status: 403, description: 'Permisos insuficientes' })
  getCustomers(): AdminCustomerSummary[] {
    return this.adminService.getCustomers();
  }

  @Get('fulfillments')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Consultar estado de órdenes de despacho (Requiere ADMIN o SUPERADMIN)' })
  @ApiResponse({ status: 200, description: 'Listado de órdenes de despacho' })
  getFulfillments(): AdminFulfillmentSummary[] {
    return this.adminService.getFulfillments();
  }

  @Post('fulfillments/:id/dispatch')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marcar despacho individual como enviado y asignar guía' })
  @ApiResponse({ status: 200, description: 'Despacho actualizado a DISPATCHED' })
  @ApiResponse({ status: 404, description: 'Despacho no encontrado' })
  dispatchOrder(@Param('id') id: string, @Body() dto: DispatchOrderDto): AdminFulfillmentSummary {
    return this.adminService.dispatchFulfillment(id, dto);
  }

  // ==========================================
  // OPERACIONES DE BODEGA Y LOGÍSTICA (ADMIN/SUPERADMIN)
  // ==========================================

  @Post('fulfillments/cutoff/:periodId')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ejecutar corte mensual de inventario para pasar cajitas a empaque (IN_PREPARATION)' })
  @ApiResponse({ status: 200, description: 'Corte mensual ejecutado' })
  async executeMonthlyCutoff(@Param('periodId') periodId: string) {
    return this.warehouseService.executeMonthlyCutoff(periodId);
  }

  @Get('fulfillments/manifest/:periodId')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Obtener manifiesto de empaque cruzado con respuestas de encuesta de clientes' })
  @ApiResponse({ status: 200, description: 'Manifiesto de empaque obtenido' })
  async getPackingManifest(@Param('periodId') periodId: string) {
    return this.warehouseService.getPackingManifest(periodId);
  }

  @Post('fulfillments/bulk-dispatch/:periodId')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generar guías masivas con transportadora y marcar órdenes como DISPATCHED' })
  @ApiResponse({ status: 200, description: 'Despacho masivo completado' })
  async executeBulkDispatch(@Param('periodId') periodId: string) {
    return this.warehouseService.executeBulkDispatch(periodId);
  }

  @Post('fulfillments/:id/incident')
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reportar incidente logístico o devolución de transportadora (RETURNED)' })
  @ApiResponse({ status: 200, description: 'Incidente registrado exitosamente' })
  async reportIncident(@Param('id') id: string, @Body() dto: ReportIncidentDto) {
    return this.warehouseService.reportIncident(id, dto.reason);
  }

  @Post('periods')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Crear un nuevo período mensual en el calendario de cajitas' })
  @ApiResponse({ status: 201, description: 'Período mensual creado' })
  createPeriod(@Body() dto: CreatePeriodDto) {
    return this.adminService.createPeriod(dto);
  }

  // ==========================================
  // OPERACIONES EXCLUSIVAS DE SUPERADMIN
  // ==========================================

  @Patch('users/:id/role')
  @Roles(UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Asignar o cambiar el rol de un usuario (EXCLUSIVO SUPERADMIN)' })
  @ApiResponse({ status: 200, description: 'Rol actualizado exitosamente' })
  @ApiResponse({ status: 403, description: 'Acceso denegado a usuarios sin rol SUPERADMIN' })
  changeRole(@Param('id') id: string, @Body() dto: ChangeUserRoleDto) {
    return this.adminService.changeUserRole(id, dto.role);
  }

  @Get('metrics')
  @Roles(UserRole.SUPERADMIN)
  @ApiOperation({ summary: 'Consultar métricas ejecutivas y MRR de la plataforma (EXCLUSIVO SUPERADMIN)' })
  @ApiResponse({ status: 200, description: 'Métricas de la plataforma obtenidas' })
  @ApiResponse({ status: 403, description: 'Acceso denegado a usuarios sin rol SUPERADMIN' })
  getMetrics(): PlatformMetrics {
    return this.adminService.getPlatformMetrics();
  }
}
