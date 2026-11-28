import {
  Controller,
  Get,
  Body,
  Patch,
  Delete,
  UseGuards,
  Query,
  Param,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserService } from './user.service.js';
import { JwtAuthGuard } from '../../common/guards/jwtAuth.guard.js';
import { ResponseMessage } from '../../common/decorators/responseMessage.decorator.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';

@ApiTags('User')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user data' })
  @ApiResponse({ status: 200, description: 'User data retrieved successfully' })
  @ResponseMessage('User data retrieved successfully')
  getOwnData(@CurrentUser('sub') userId: string) {
    return this.userService.findOne(userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user account' })
  @ApiResponse({ status: 200, description: 'Account updated successfully' })
  @ApiResponse({
    status: 409,
    description: 'Email or mobile number already exists',
  })
  @ResponseMessage('Account updated successfully')
  updateOwnAccount(
    @CurrentUser('sub') userId: string,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.userService.update(userId, updateUserDto);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Delete current user account' })
  @ApiResponse({ status: 200, description: 'Account deleted successfully' })
  @ResponseMessage('Account deleted successfully')
  deleteOwnAccount(@CurrentUser('sub') userId: string) {
    return this.userService.remove(userId);
  }

  @Get('by-recovery-email')
  @ApiOperation({ summary: 'Find accounts by recovery email' })
  @ApiQuery({
    name: 'recoveryEmail',
    required: true,
    example: 'recovery@example.com',
  })
  @ApiResponse({ status: 200, description: 'Accounts retrieved successfully' })
  @ResponseMessage('Accounts retrieved successfully')
  getByRecoveryEmail(@Query('recoveryEmail') recoveryEmail: string) {
    return this.userService.findByRecoveryEmail(recoveryEmail);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get public profile of a user' })
  @ApiParam({
    name: 'id',
    description: 'User ID',
    example: '507f1f77bcf86cd799439011',
  })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ResponseMessage('Profile retrieved successfully')
  getProfile(@Param('id', ParseObjectIdPipe) userId: string) {
    return this.userService.getPublicProfile(userId);
  }
}
