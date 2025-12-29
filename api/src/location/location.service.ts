import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel } from 'mongoose';
import { BaseService } from '../common/services/base.service';
import { Location, LocationDocument } from './schemas/location.schema';

@Injectable()
export class LocationService extends BaseService<LocationDocument> {
    constructor(
        @InjectModel(Location.name)
        private locationModel: Model<LocationDocument> & PaginateModel<LocationDocument>,
    ) {
        super(locationModel, Location.name);
    }
}
