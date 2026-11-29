import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Job, JobDocument } from './schema/job.schema.js';
import { Company, CompanyDocument } from '../company/schema/company.schema.js';
import { CreateJobDto } from './dto/createJob.dto.js';
import { UpdateJobDto } from './dto/updateJob.dto.js';
import { FilterJobsDto } from './dto/filterJobs.dto.js';
import {
  Application,
  ApplicationDocument,
} from '../application/schema/application.schema.js';
import { SupabaseStorageService } from '../../shared/services/supabase-storage.service.js';
import { escapeRegex } from '../../common/utils/escape-regex.util.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import {
  PaginationResult,
  buildPaginationMeta,
  normalizePagination,
} from '../../common/interfaces/pagination.interface.js';

@Injectable()
export class JobService {
  constructor(
    @InjectModel(Job.name) private jobModel: Model<JobDocument>,
    @InjectModel(Application.name)
    private applicationModel: Model<ApplicationDocument>,
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    private readonly storageService: SupabaseStorageService,
  ) {}

  async create(userId: string, dto: CreateJobDto) {
    const company = await this.companyModel.findById(dto.companyId);
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    if (company.companyHR.toString() !== userId) {
      throw new ForbiddenException('You do not own this company');
    }

    return this.jobModel.create({ ...dto, addedBy: userId });
  }

  async update(id: string, userId: string, dto: UpdateJobDto) {
    const job = await this.jobModel.findById(id);
    if (!job) {
      throw new NotFoundException('Job not found');
    }
    if (job.addedBy.toString() !== userId) {
      throw new ForbiddenException('You do not own this job');
    }

    return this.jobModel.findByIdAndUpdate(id, dto, {
      returnDocument: 'after',
    });
  }

  async remove(id: string, userId: string) {
    const job = await this.jobModel.findById(id);
    if (!job) {
      throw new NotFoundException('Job not found');
    }
    if (job.addedBy.toString() !== userId) {
      throw new ForbiddenException('You do not own this job');
    }

    // Delete resume files from Supabase before deleting applications
    const applications = await this.applicationModel.find({ jobId: job._id });
    for (const application of applications) {
      try {
        await this.storageService.deleteFile(application.resume.path);
      } catch {
        // Ignore Supabase delete errors to avoid blocking job deletion.
        // The database record is still removed.
      }
    }

    // Delete applications and then the job
    await this.applicationModel.deleteMany({ jobId: job._id });
    return this.jobModel.findByIdAndDelete(id);
  }

  async findAllWithCompany(
    pagination: PaginationDto,
  ): Promise<PaginationResult<JobDocument>> {
    const { page, limit } = normalizePagination(pagination);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.jobModel.find().sort({ _id: -1 }).skip(skip).limit(limit).populate('companyId').exec(),
      this.jobModel.countDocuments(),
    ]);

    return {
      data,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async findByCompanyName(
    companyName: string,
    pagination: PaginationDto,
  ): Promise<PaginationResult<JobDocument>> {
    const company = await this.companyModel.findOne({
      companyName: { $regex: escapeRegex(companyName), $options: 'i' },
    });
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const { page, limit } = normalizePagination(pagination);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.jobModel
        .find({ companyId: company._id.toString() })
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.jobModel.countDocuments({ companyId: company._id.toString() }),
    ]);

    return {
      data,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async filter(
    filters: FilterJobsDto,
    pagination: PaginationDto,
  ): Promise<PaginationResult<JobDocument>> {
    const query: Record<string, any> = {};

    if (filters.workingTime) query.workingTime = filters.workingTime;
    if (filters.jobLocation) query.jobLocation = filters.jobLocation;
    if (filters.seniorityLevel) query.seniorityLevel = filters.seniorityLevel;
    if (filters.jobTitle) {
      query.jobTitle = { $regex: escapeRegex(filters.jobTitle), $options: 'i' };
    }
    if (filters.technicalSkills) {
      const skillsArray = filters.technicalSkills
        .split(',')
        .map((s) => s.trim());
      query.technicalSkills = { $in: skillsArray };
    }

    const { page, limit } = normalizePagination(pagination);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.jobModel
        .find(query)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate('companyId')
        .exec(),
      this.jobModel.countDocuments(query),
    ]);

    return {
      data,
      meta: buildPaginationMeta(page, limit, total),
    };
  }
}
