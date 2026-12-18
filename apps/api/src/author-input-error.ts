import { BadRequestException, ConflictException } from '@nestjs/common';
import type { AuthorInputCode } from '@eternalia/contracts';

// Preserve Nest's status and Japanese message. The UI translates only known codes.
export function invalidInput(code:AuthorInputCode, message:string) {
  return new BadRequestException({statusCode:400,error:'Bad Request',code,message});
}
export function inputConflict(code:AuthorInputCode, message:string) {
  return new ConflictException({statusCode:409,error:'Conflict',code,message});
}
