import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  

  
  app.enableCors();
  
  await app.listen(3000);
  console.log('Calendar API running on http://localhost:3000');
}
bootstrap();