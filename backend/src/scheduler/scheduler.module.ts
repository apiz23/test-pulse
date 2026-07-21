import { Module } from '@nestjs/common';
import { TestRunnerModule } from '../test-runner/test-runner.module';
import { SchedulerService } from './scheduler.service';

@Module({
  imports: [TestRunnerModule],
  providers: [SchedulerService],
  exports: [SchedulerService],
})
export class SchedulerModule {}
