import {
    Injectable,
    UnauthorizedException,
    ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { LoginDto, RegisterDto } from './dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { AuthResponse } from './interfaces/auth-response.interface';
import { StringValue } from 'ms';

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) { }

    // ─── Register ───────────────────────────────────────────────
    async register(registerDto: RegisterDto): Promise<AuthResponse> {
        const { password, email, ...rest } = registerDto;

        const exists = await this.userRepository.findOne({ where: { email } });
        if (exists) throw new ConflictException(`El email ${email} ya está registrado`);

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = this.userRepository.create({
            ...rest,
            email,
            password: hashedPassword,
        });

        await this.userRepository.save(user);
        return this.generateTokens(user);
    }

    // ─── Login ───────────────────────────────────────────────────
    async login(loginDto: LoginDto): Promise<AuthResponse> {
        const { email, password } = loginDto;

        // select: false en password — necesitamos addSelect para traerlo
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.password')
            .where('user.email = :email', { email })
            .andWhere('user.isActive = true')
            .getOne();

        if (!user) throw new UnauthorizedException('Credenciales inválidas');

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) throw new UnauthorizedException('Credenciales inválidas');

        return this.generateTokens(user);
    }

    // ─── Refresh Token ───────────────────────────────────────────
    async refreshToken(userId: string): Promise<{ accessToken: string }> {
        const user = await this.userRepository.findOne({
            where: { id: userId, isActive: true },
        });
        if (!user) throw new UnauthorizedException('Usuario no encontrado');

        const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
        const accessToken = this.jwtService.sign(payload);

        return { accessToken };
    }

    // ─── Current User ────────────────────────────────────────────
    async getMe(userId: string): Promise<User> {
        return this.userRepository.findOneOrFail({ where: { id: userId } });
    }

    // ─── Helpers privados ─────────────────────────────────────────
    private generateTokens(user: User): AuthResponse {
        const payload: JwtPayload = {
            sub: user.id,
            email: user.email,
            role: user.role,
        };

        const accessToken = this.jwtService.sign(payload);

        const secret = this.configService.get<string>('JWT_REFRESH_SECRET');
        const expiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN');

        const refreshToken = this.jwtService.sign(payload, {
            secret: secret!,
            expiresIn: expiresIn as StringValue,
        });

        return {
            accessToken,
            refreshToken,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        };
    }
}