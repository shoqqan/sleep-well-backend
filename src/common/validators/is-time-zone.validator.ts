import { ValidationOptions, registerDecorator } from 'class-validator';
import { isValidTimeZone } from '../time/local-time.js';

/** Validates an IANA time zone name such as "Asia/Almaty". */
export function IsTimeZone(options?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol) => {
    registerDecorator({
      name: 'isTimeZone',
      target: target.constructor,
      propertyName: propertyName.toString(),
      options: {
        message: `${propertyName.toString()} must be a valid IANA time zone`,
        ...options,
      },
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && isValidTimeZone(value),
      },
    });
  };
}
