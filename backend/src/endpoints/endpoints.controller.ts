import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { EndpointsService } from './endpoints.service';
import { TestRunsService } from '../test-runner/test-runs.service';
import { TestExecutionService } from '../test-runner/test-execution.service';
import { SchedulerService } from '../scheduler/scheduler.service';
import { ListTestRunsDto } from '../test-runner/dto/list-test-runs.dto';
import { CreateEndpointDto } from './dto/create-endpoint.dto';
import { UpdateEndpointDto } from './dto/update-endpoint.dto';

@Controller('endpoints')
export class EndpointsController {
  constructor(
    private readonly endpointsService: EndpointsService,
    private readonly testExecutionService: TestExecutionService,
    private readonly testRunsService: TestRunsService,
    private readonly schedulerService: SchedulerService,
  ) {}

  @Get()
  findAll() {
    return this.endpointsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.endpointsService.findOne(id);
  }

  @Post()
  async create(@Body() dto: CreateEndpointDto) {
    const endpoint = await this.endpointsService.create(dto);
    this.schedulerService.syncJob(endpoint);
    return endpoint;
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateEndpointDto) {
    const endpoint = await this.endpointsService.update(id, dto);
    this.schedulerService.syncJob(endpoint);
    return endpoint;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    await this.endpointsService.remove(id);
    this.schedulerService.removeJob(id);
  }

  @Post(':id/run')
  async runTest(@Param('id') id: string) {
    const endpoint = await this.endpointsService.findOne(id);
    return this.testExecutionService.execute(endpoint);
  }

  @Get(':id/runs')
  async listRuns(@Param('id') id: string, @Query() query: ListTestRunsDto) {
    await this.endpointsService.findOne(id);
    return this.testRunsService.findAllForEndpoint(id, query);
  }
}
