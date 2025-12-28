import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PaginateModel, Types } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { BaseService } from '../common/services/base.service';
import * as bcrypt from 'bcrypt';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
// import { BunnyStorageService } from '../utils/bunny/services/bunny-storage.service';
import { RoleService } from '../role/role.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { PhoneFormat } from '../sms/enums';
import {
  isValidPhoneNumber,
  normalizePhoneNumber,
} from '../sms/utils/phone-number.util';

@Injectable()
export class UserService extends BaseService<UserDocument> {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument> & PaginateModel<UserDocument>,
    // private readonly bunnyStorageService: BunnyStorageService,
    @Inject(forwardRef(() => RoleService))
    private readonly roleService: RoleService,
  ) {
    super(userModel, User.name);
  }

  /**
   * Helper method to check for duplicate email
   */
  private async checkEmailDuplicate(
    email: string,
    excludeUserId?: string,
  ): Promise<void> {
    const query: any = {
      email: {
        $regex: new RegExp(
          `^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
          'i',
        ),
      },
    };

    if (excludeUserId) {
      query._id = { $ne: excludeUserId };
    }

    const existingUser = await this.userModel.findOne(query);
    if (existingUser) {
      throw new BadRequestException(
        'Email address is already registered. Please use a different email.',
      );
    }
  }

  /**
   * Helper method to check for duplicate phone
   */
  private async checkPhoneDuplicate(
    phone: string,
    excludeUserId?: string,
  ): Promise<void> {
    const query: any = {
      phone: {
        $regex: new RegExp(
          `^${phone.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
          'i',
        ),
      },
    };

    if (excludeUserId) {
      query._id = { $ne: excludeUserId };
    }

    const existingUser = await this.userModel.findOne(query);
    if (existingUser) {
      throw new BadRequestException(
        'Phone number is already registered. Please use a different phone number.',
      );
    }
  }

  /**
   * Custom create method that validates for duplicates before creating user
   */
  async create(
    createDto: Partial<UserDocument>,
    user: any,
  ): Promise<UserDocument> {
    const createUserDto = createDto as CreateUserDto;

    // check if phone is valid
    if (!isValidPhoneNumber(createUserDto.phone)) {
      throw new BadRequestException('Invalid phone number');
    }

    createUserDto.phone = normalizePhoneNumber(
      createUserDto.phone || '',
      PhoneFormat.INTERNATIONAL,
    ) as string;

    // Check for phone duplicates (if phone is provided)
    if (createUserDto.phone) {
      await this.checkPhoneDuplicate(createUserDto.phone);
    }

    // Check for email duplicates
    if (createUserDto.email) {
      await this.checkEmailDuplicate(createUserDto.email);
    }

    // Set default values
    const userData = {
      ...createUserDto,
      status: createUserDto.status || 'active',
      isVerified: false,
      createdBy: user?._id || user?.id, // Set createdBy to current user
    };

    // Convert role string to ObjectId if provided
    if (userData.role && typeof userData.role === 'string') {
      userData.role = new Types.ObjectId(userData.role as string);
    }

    // Convert createdBy string to ObjectId if provided
    if (userData.createdBy && typeof userData.createdBy === 'string') {
      userData.createdBy = new Types.ObjectId(userData.createdBy);
    }

    // Create the user
    const newUser = new this.userModel(userData);
    return newUser.save();
  }

  async updateSessionToken(userId: string, token: string) {
    return this.userModel.findByIdAndUpdate(
      userId,
      { currentSessionToken: token },
      { new: true },
    );
  }

  async removeSession(userId: string, token: string) {
    return this.userModel.findByIdAndUpdate(
      userId,
      { $unset: { currentSessionToken: 1 } },
      { new: true },
    );
  }

  async validatePassword(userId: string, password: string): Promise<boolean> {
    const user = await this.userModel.findById(userId).select('+password');
    if (!user) {
      throw new BadRequestException('User not found');
    }
    return bcrypt.compare(password, user.password);
  }

  async verifyUser(userId: string, isVerified: boolean): Promise<UserDocument> {
    const user = await this.userModel.findByIdAndUpdate(
      userId,
      { isVerified },
      { new: true },
    );

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async changeStatus(userId: string, status: string): Promise<UserDocument> {
    const validStatuses = ['active', 'inactive', 'suspended'];
    if (!validStatuses.includes(status)) {
      throw new BadRequestException(
        `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      );
    }

    const user = await this.userModel.findByIdAndUpdate(
      userId,
      { status },
      { new: true },
    );

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async changeRole(userId: string, roleId: string): Promise<UserDocument> {
    const user = await this.userModel
      .findByIdAndUpdate(userId, { role: roleId }, { new: true })
      .populate('role');

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(
    userId: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserDocument> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check for email duplicates if email is being updated
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      await this.checkEmailDuplicate(updateUserDto.email, userId);
    }

    // Check for phone duplicates if phone is being updated
    if (updateUserDto.phone && updateUserDto.phone !== user.phone) {
      await this.checkPhoneDuplicate(updateUserDto.phone, userId);
    }

    // Update user properties individually to avoid type issues
    if (updateUserDto.role) {
      user.role = new Types.ObjectId(updateUserDto.role);
    }
    if (updateUserDto.firstName !== undefined) {
      user.firstName = updateUserDto.firstName;
    }
    if (updateUserDto.lastName !== undefined) {
      user.lastName = updateUserDto.lastName;
    }
    if (updateUserDto.email !== undefined) {
      user.email = updateUserDto.email;
    }
    if (updateUserDto.phone !== undefined) {
      user.phone = updateUserDto.phone;
    }
    if (updateUserDto.status !== undefined) {
      user.status = updateUserDto.status as 'active' | 'inactive' | 'suspended';
    }
    if (updateUserDto.profileImage !== undefined) {
      user.image = updateUserDto.profileImage; // Map profileImage to image field
    }

    if (updateUserDto.password !== undefined) {
      user.password = updateUserDto.password;
    }

    return user.save();
  }

  async updateProfile(
    userId: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<UserDocument> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check for email duplicates if email is being updated
    if (updateProfileDto.email && updateProfileDto.email !== user.email) {
      await this.checkEmailDuplicate(updateProfileDto.email, userId);
    }

    // Check for phone duplicates if phone is being updated
    if (updateProfileDto.phone && updateProfileDto.phone !== user.phone) {
      await this.checkPhoneDuplicate(updateProfileDto.phone, userId);
    }

    const updatedUser = await this.userModel.findByIdAndUpdate(
      userId,
      updateProfileDto,
      { new: true },
    );

    if (!updatedUser) {
      throw new NotFoundException('User not found');
    }

    return updatedUser;
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<UserDocument> {
    const user = await this.userModel.findById(userId).select('+password');
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    // Check if old and new passwords are the same
    if (changePasswordDto.currentPassword === changePasswordDto.newPassword) {
      throw new BadRequestException(
        'New password must be different from current password',
      );
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(
      changePasswordDto.newPassword,
      salt,
    );

    const updatedUser = await this.userModel.findByIdAndUpdate(
      userId,
      { password: hashedPassword },
      { new: true },
    );

    if (!updatedUser) {
      throw new NotFoundException('User not found');
    }

    return updatedUser;
  }

  async getProfile(userId: string): Promise<UserDocument> {
    const user = await this.userModel.findById(userId).populate('role');
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateProfileImage(
    userId: string,
    imageUrl: string,
  ): Promise<UserDocument> {
    const user = await this.userModel.findByIdAndUpdate(
      userId,
      { profileImage: imageUrl },
      { new: true },
    );
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }
}
