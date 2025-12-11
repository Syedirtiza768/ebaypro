import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
    });
  }

  async updateEbayCredentials(
    userId: string,
    credentials: {
      appId?: string;
      certId?: string;
      devId?: string;
      userToken?: string;
    },
  ): Promise<User> {
    const user = await this.findById(userId);
    user.ebayCredentials = {
      ...user.ebayCredentials,
      ...credentials,
    };
    return this.usersRepository.save(user);
  }
}
