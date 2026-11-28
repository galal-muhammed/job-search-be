import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { User } from './schema/user.schema.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { Company } from '../company/schema/company.schema.js';
import { Job } from '../job/schema/job.schema.js';
import { Application } from '../application/schema/application.schema.js';
import { SupabaseStorageService } from '../../shared/services/supabase-storage.service.js';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    @InjectModel(Company.name) private companyModel: Model<Company>,
    @InjectModel(Job.name) private jobModel: Model<Job>,
    @InjectModel(Application.name) private applicationModel: Model<Application>,
    private readonly storageService: SupabaseStorageService,
  ) {}

  async findOne(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    if (updateUserDto.email) {
      const emailTaken = await this.userModel.findOne({
        email: updateUserDto.email,
        _id: { $ne: id },
      });
      if (emailTaken) {
        throw new ConflictException('Email already in use');
      }
    }

    if (updateUserDto.mobileNumber) {
      const mobileTaken = await this.userModel.findOne({
        mobileNumber: updateUserDto.mobileNumber,
        _id: { $ne: id },
      });
      if (mobileTaken) {
        throw new ConflictException('Mobile number already in use');
      }
    }
    const updateData: Record<string, any> = { ...updateUserDto };

    if (updateUserDto.firstName || updateUserDto.lastName) {
      const user = await this.userModel.findById(id);
      if (user) {
        const firstName = updateUserDto.firstName ?? user.firstName;
        const lastName = updateUserDto.lastName ?? user.lastName;
        updateData.userName = `${firstName} ${lastName}`;
      }
    }

    const updated = await this.userModel.findByIdAndUpdate(id, updateData, {
      returnDocument: 'after',
    });

    if (!updated) {
      throw new NotFoundException('User not found');
    }

    return updated;
  }

  async remove(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const applicationsToDelete: Application[] = [];

    // Applications submitted by this user
    const userApplications = await this.applicationModel.find({ userId: id });
    applicationsToDelete.push(...userApplications);

    // Find companies owned by this user
    const companies = await this.companyModel.find({ companyHR: id });
    const companyIds = companies.map((c) => c._id.toString());

    let jobIds: string[] = [];
    if (companyIds.length > 0) {
      // Find jobs owned by those companies
      const jobs = await this.jobModel.find({ companyId: { $in: companyIds } });
      jobIds = jobs.map((j) => j._id.toString());

      if (jobIds.length > 0) {
        // Applications for those jobs
        const companyApplications = await this.applicationModel.find({
          jobId: { $in: jobIds },
        });
        applicationsToDelete.push(...companyApplications);
      }
    }

    // Delete resume files from Supabase before deleting database records
    await this.deleteApplicationResumes(applicationsToDelete);

    // Delete applications submitted by this user
    await this.applicationModel.deleteMany({ userId: id });

    if (jobIds.length > 0) {
      // Delete applications for those jobs
      await this.applicationModel.deleteMany({ jobId: { $in: jobIds } });

      // Delete jobs
      await this.jobModel.deleteMany({ companyId: { $in: companyIds } });
    }

    // Delete companies
    await this.companyModel.deleteMany({ companyHR: id });

    // Delete the user
    await this.userModel.findByIdAndDelete(id);

    return { message: 'Account and related data deleted successfully' };
  }

  private async deleteApplicationResumes(applications: Application[]) {
    for (const application of applications) {
      try {
        await this.storageService.deleteFile(application.resume.path);
      } catch {
        // Ignore Supabase delete errors to avoid blocking deletion.
        // The database record is still removed.
      }
    }
  }

  async findByRecoveryEmail(recoveryEmail: string) {
    const users = await this.userModel.find({ recoveryEmail });
    if (!users.length) {
      throw new NotFoundException('No accounts found for this recovery email');
    }
    return users;
  }

  async getPublicProfile(id: string) {
    const user = await this.userModel
      .findById(id)
      .select('firstName lastName userName role status DOB');
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
