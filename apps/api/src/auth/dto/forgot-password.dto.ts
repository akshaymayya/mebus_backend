import {
  IsEmail,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ForgotPasswordDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  organisationSlug!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;
}
