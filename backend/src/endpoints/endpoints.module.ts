import { Module } from '@nestjs/common';
import { TestRunnerModule } from '../test-runner/test-runner.module';
import { SchedulerModule } from '../scheduler/scheduler.module';
import { EndpointsController } from './endpoints.controller';
import { EndpointsService } from './endpoints.service';

@Module({
  imports: [TestRunnerModule, SchedulerModule],
  controllers: [EndpointsController],
  providers: [EndpointsService],
  exports: [EndpointsService],
})
export class EndpointsModule {}
