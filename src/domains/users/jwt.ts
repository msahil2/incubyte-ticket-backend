import jwt from "jsonwebtoken";
import type { UserJwtPayload } from "./schema.js";

// service
import { configService, type ConfigService } from "../../service/config/index.js";

export enum TokenType {
    ACCESS = 'access',
    REFRESH = 'refresh'
}

export class JwtService {
    constructor(private readonly configService: ConfigService) {}

    public generateAccessToken(payload: UserJwtPayload): string {
        const secret = this.configService.get('ACCESS_TOKEN_SECRET');
        return jwt.sign(payload, secret, {
            issuer: 'backend',
            expiresIn: '30m',
            algorithm: 'HS512',
            header: {
                alg: 'HS512',
                typ: TokenType.ACCESS
            }
        });
    }

    public validateAccessToken<T>(tokenType: keyof typeof TokenType, token: string): T {
        const secret = this.configService.get(
            tokenType === 'ACCESS' ? 'ACCESS_TOKEN_SECRET' : 'REFRESH_TOKEN_SECRET'
        );
        return jwt.verify(token, secret, {
            algorithms: ['HS512']
        }) as T;
    }

    public generateRefreshToken(payload: UserJwtPayload): string {
        const secret = this.configService.get('REFRESH_TOKEN_SECRET');
        return jwt.sign(payload, secret, {
            issuer: 'backend',
            expiresIn: '2d',
            algorithm: 'HS512',
            header: {
                alg: 'HS512',
                typ: TokenType.REFRESH
            }
        });
    }
}

export const jwtService = new JwtService(configService);
