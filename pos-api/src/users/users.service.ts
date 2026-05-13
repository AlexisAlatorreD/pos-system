import {
  Injectable, NotFoundException,
  ConflictException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import {
  CreateUserDto, UpdateUserDto,
  ChangePasswordDto, QueryUserDto,
} from './dto';

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  lastPage: number;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // ─── Crear ──────────────────────────────────────────────────
  async create(createUserDto: CreateUserDto): Promise<User> {
    const { password, email, ...rest } = createUserDto;

    const exists = await this.userRepository.findOne({ where: { email } });
    if (exists) throw new ConflictException(`El email ${email} ya está registrado`);

    const user = this.userRepository.create({
      ...rest,
      email,
      password: await bcrypt.hash(password, 10),
    });

    return this.userRepository.save(user);
  }

  // ─── Listar con paginación y filtros ────────────────────────
  async findAll(query: QueryUserDto): Promise<PaginatedResult<User>> {
    const { search, role, isActive, page = 1, limit = 10 } = query;

    const qb = this.userRepository.createQueryBuilder('user');

    if (search) {
      qb.andWhere(
        '(user.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }
    if (role)              qb.andWhere('user.role = :role', { role });
    if (isActive !== undefined) qb.andWhere('user.isActive = :isActive', { isActive });

    qb.orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page,
      lastPage: Math.ceil(total / limit),
    };
  }

  // ─── Obtener uno ─────────────────────────────────────────────
  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`Usuario ${id} no encontrado`);
    return user;
  }

  // ─── Actualizar ──────────────────────────────────────────────
  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const exists = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });
      if (exists) throw new ConflictException('El email ya está en uso');
    }

    Object.assign(user, updateUserDto);
    return this.userRepository.save(user);
  }

  // ─── Cambiar contraseña ──────────────────────────────────────
  async changePassword(id: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne();

    if (!user) throw new NotFoundException('Usuario no encontrado');

    const isMatch = await bcrypt.compare(dto.currentPassword, user.password);
    if (!isMatch) throw new BadRequestException('Contraseña actual incorrecta');

    user.password = await bcrypt.hash(dto.newPassword, 10);
    await this.userRepository.save(user);
  }

  // ─── Activar / Desactivar ─────────────────────────────────────
  async toggleStatus(id: string): Promise<User> {
    const user = await this.findOne(id);
    user.isActive = !user.isActive;
    return this.userRepository.save(user);
  }

  // ─── Soft delete ─────────────────────────────────────────────
  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.softRemove(user);
  }
}