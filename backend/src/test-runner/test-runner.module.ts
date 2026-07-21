import { Module } from '@nestjs/common';
import { TestRunnerService } from './test-runner.service';
import { TestRunsService } from './test-runs.service';
import { TestExecutionService } from './test-execution.service';
import { AlertsService } from './alerts.service';

@Module({
  providers: [
    TestRunnerService,
    TestRunsService,
    TestExecutionService,
    AlertsService,
  ],
  exports: [TestRunnerService, TestRunsService, TestExecutionService],
})
export class TestRunnerModule {}
