import { Controller, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PoliciesGuard } from '../common/casl/guards/policy.guard';
import { BaseController } from '../common/controllers/base.controller';
import { LocationService } from './location.service';
import { LocationDocument } from './schemas/location.schema';

@ApiTags('Locations')
@Controller('locations')
@UseGuards(JwtAuthGuard, PoliciesGuard)
export class LocationController extends BaseController<LocationDocument> {
    constructor(private readonly locationService: LocationService) {
        super(locationService, 'Location');
    }
}
