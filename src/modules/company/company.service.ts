import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Company, CompanyDocument } from './schema/company.schema.js';
import { CreateCompanyDto } from './dto/createCompany.dto.js';
import { UpdateCompanyDto } from './dto/updateCompany.dto.js';
import { Job, JobDocument } from '../job/schema/job.schema.js';
import { Application } from '../application/schema/application.schema.js';
import { SupabaseStorageService } from '../../shared/services/supabase-storage.service.js';
import { escapeRegex } from '../../common/utils/escape-regex.util.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import {
  PaginationResult,
  buildPaginationMeta,
  normalizePagination,
} from '../../common/interfaces/pagination.interface.js';

@Injectable()
export class CompanyService {
  constructor(
    @InjectModel(Company.name) private companyModel: Model<CompanyDocument>,
    @InjectModel(Job.name) private jobModel: Model<JobDocument>,
    @InjectModel(Application.name) private applicationModel: Model<Application>,
    private readonly storageService: SupabaseStorageService,
  ) {}

  async create(userId: string, dto: CreateCompanyDto) {
    const nameTaken = await this.companyModel.findOne({
      companyName: dto.companyName,
    });
    if (nameTaken) {
      throw new ConflictException('Company name already exists');
    }

    const emailTaken = await this.companyModel.findOne({
      companyEmail: dto.companyEmail,
    });
    if (emailTaken) {
      throw new ConflictException('Company email already exists');
    }

    return this.companyModel.create({ ...dto, companyHR: userId });
  }

  async findOne(id: string) {
    const company = await this.companyModel.findById(id);
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const jobs = await this.jobModel.find({
      companyId: company._id.toString(),
    });

    return {
      ...company.toObject(),
      jobs,
    };
  }

  async update(id: string, userId: string, dto: UpdateCompanyDto) {
    const company = await this.companyModel.findById(id);
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    if (company.companyHR.toString() !== userId) {
      throw new ForbiddenException('You do not own this company');
    }

    if (dto.companyName) {
      const nameTaken = await this.companyModel.findOne({
        companyName: dto.companyName,
        _id: { $ne: id },
      });
      if (nameTaken) {
        throw new ConflictException('Company name already exists');
      }
    }

    if (dto.companyEmail) {
      const emailTaken = await this.companyModel.findOne({
        companyEmail: dto.companyEmail,
        _id: { $ne: id },
      });
      if (emailTaken) {
        throw new ConflictException('Company email already exists');
      }
    }

    const updated = await this.companyModel.findByIdAndUpdate(id, dto, {
      returnDocument: 'after',
    });

    return updated;
  }

  async remove(id: string, userId: string) {
    const company = await this.companyModel.findById(id);
    if (!company) {
      throw new NotFoundException('Company not found');
    }

    if (company.companyHR.toString() !== userId) {
      throw new ForbiddenException('You do not own this company');
    }

    // Find jobs owned by this company
    const jobs = await this.jobModel.find({ companyId: id });
    const jobIds = jobs.map((j) => j._id.toString());

    if (jobIds.length > 0) {
      // Delete resume files from Supabase before deleting database records
      const applications = await this.applicationModel.find({
        jobId: { $in: jobIds },
      });
      for (const application of applications) {
        try {
          await this.storageService.deleteFile(application.resume.path);
        } catch {
          // Ignore Supabase delete errors to avoid blocking deletion.
          // The database record is still removed.
        }
      }

      // Delete applications for those jobs
      await this.applicationModel.deleteMany({ jobId: { $in: jobIds } });

      // Delete jobs
      await this.jobModel.deleteMany({ companyId: id });
    }

    // Delete the company
    await this.companyModel.findByIdAndDelete(id);

    return {
      message: 'Company and related jobs/applications deleted successfully',
    };
  }

  async searchByName(
    name: string,
    pagination: PaginationDto,
  ): Promise<PaginationResult<CompanyDocument>> {
    const { page, limit } = normalizePagination(pagination);
    const skip = (page - 1) * limit;

    const query = {
      companyName: { $regex: escapeRegex(name), $options: 'i' },
    };

    const [data, total] = await Promise.all([
      this.companyModel.find(query).skip(skip).limit(limit).exec(),
      this.companyModel.countDocuments(query),
    ]);

    return {
      data,
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async findMyCompanies(
    userId: string,
    pagination: PaginationDto,
  ): Promise<PaginationResult<CompanyDocument>> {
    const { page, limit } = normalizePagination(pagination);
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.companyModel
        .find({ companyHR: userId })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.companyModel.countDocuments({ companyHR: userId }),
    ]);

    return {
      data,
      meta: buildPaginationMeta(page, limit, total),
    };
  }
}
