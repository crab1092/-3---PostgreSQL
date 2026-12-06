import { Controller, Get, Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { ApiOperation, ApiTags, DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { InjectDataSource, TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { CategoriesModule } from './catalog/categories';
import { ProductsModule } from './catalog/products';
import { postgresOptions } from './database-options';

@ApiTags('health')
@Controller('health')
class HealthController {
  constructor(@InjectDataSource() private readonly postgres: DataSource) {}

  @Get()
  @ApiOperation({ summary: 'Проверить соединения с базами данных' })
  async health() {
    await this.postgres.query('SELECT 1');
    return { status: 'ok', postgres: 'ok' };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...postgresOptions(config.getOrThrow<string>('DATABASE_URL')),
        retryAttempts: 2,
      }),
    }),
    CategoriesModule,
    ProductsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

export async function createApp() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'], abortOnError: false });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    validationError: { target: false, value: false },
  }));
  const options = new DocumentBuilder()
    .setTitle('КТ 3. NestJS API')
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, options));
  return app;
}
