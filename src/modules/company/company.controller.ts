import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CompanyService } from './company.service.js';
import { JwtAuthGuard } from '../../common/guards/jwtAuth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ResponseMessage } from '../../common/decorators/responseMessage.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { Role } from '../user/enum/role.enum.js';
import { CreateCompanyDto } from './dto/createCompany.dto.js';
import { UpdateCompanyDto } from './dto/updateCompany.dto.js';
import { SearchCompanyQueryDto } from './dto/search-company.query.dto.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';

@ApiTags('Company')
@ApiBearerAuth()
@Controller('company')
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Create a new company (Company HR only)' })
  @ApiResponse({ status: 201, description: 'Company created successfully' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - requires Company_HR role',
  })
  @ResponseMessage('Company created successfully')
  create(@CurrentUser('sub') userId: string, @Body() dto: CreateCompanyDto) {
    return this.companyService.create(userId, dto);
  }

  @Get('search')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR, Role.User])
  @ApiOperation({ summary: 'Search companies by name' })
  @ApiQuery({ name: 'name', required: true, example: 'Acme' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Search results retrieved successfully',
  })
  @ResponseMessage('Search results retrieved successfully')
  search(
    @Query() query: SearchCompanyQueryDto,
    @Query() pagination: PaginationDto,
  ) {
    return this.companyService.searchByName(query.name, pagination);
  }

  @Get('my-companies')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Get companies owned by the current HR' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: 'Your companies retrieved successfully',
  })
  @ResponseMessage('Your companies retrieved successfully')
  findMyCompanies(
    @CurrentUser('sub') userId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.companyService.findMyCompanies(userId, pagination);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Get company by ID' })
  @ApiParam({
    name: 'id',
    description: 'Company ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({
    status: 200,
    description: 'Company data retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Company not found' })
  @ResponseMessage('Company data retrieved successfully')
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.companyService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Update a company' })
  @ApiParam({
    name: 'id',
    description: 'Company ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({ status: 200, description: 'Company updated successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - not the company HR' })
  @ResponseMessage('Company updated successfully')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateCompanyDto,
  ) {
    return this.companyService.update(id, userId, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([Role.Company_HR])
  @ApiOperation({ summary: 'Delete a company' })
  @ApiParam({
    name: 'id',
    description: 'Company ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({ status: 200, description: 'Company deleted successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - not the company HR' })
  @ResponseMessage('Company deleted successfully')
  remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.companyService.remove(id, userId);
  }
}
