
import {
    Module,
    InternalServerErrorException,
} from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { EmailModule } from '../email/email.module.js';

@Module({
    imports: [
        EmailModule,
        JwtModule.registerAsync({
            useFactory: () => {
                const secret = process.env.JWT_ACCESS_SECRET;

                if (!secret) {
                    throw new InternalServerErrorException(
                        'JWT_ACCESS_SECRET is not configured',
                    );
                }

                return {
                    secret,
                    signOptions: { expiresIn: 900 },
                };
            },
        }),
    ],
    controllers: [AuthController],
    providers: [AuthService, JwtStrategy],
    exports: [AuthService],
})
export class AuthModule { }
