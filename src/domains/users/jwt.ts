import * as jwt from "jsonwebtoken";
import type { User } from "./schema.js";

// service
import { configService, type ConfigService } from "../../service/config/index.js";

export enum TokenType {
    ACCESS = 'access',
    REFRESH = 'refresh'
}

export class JwtService {
    constructor(private readonly configService: ConfigService) {}

    public generateAccessToken(payload: User): String {
        const secret = this.configService.get('ACCESS_TOKEN_SECRET');
        return jwt.sign(payload, secret, {
            issuer: 'backend',
            expiresIn: '10m',
            header: {
                typ: TokenType.ACCESS,
                alg: 'PS512'
            }
        }) as string;
    }

    public validateAccessToken<T>(tokenType: keyof typeof TokenType, token: string): T {
        const secret = this.configService.get(
            tokenType === 'ACCESS' ? 'ACCESS_TOKEN_SECRET' : 'REFRESH_TOKEN_SECRET');
        return jwt.verify(token, secret) as T;
    }

    public generateRefreshToken(payload: User): string {
        const secret = this.configService.get('REFRESH_TOKEN_SECRET');
        return jwt.sign(payload, secret, {
            issuer: 'backend',
            expiresIn: '2d',
            header: {
                typ: TokenType.REFRESH,
                alg: 'PS512'
            }
        }) as string;
    }
}

const jwtService = new JwtService(configService);