import * as bcrypt from 'bcrypt';

const saltNumber: number = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

export const hashPass = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(saltNumber);
  const hashPassword: string = await bcrypt.hash(password, salt);
  return hashPassword;
};

export const comparePass = async (
  password: string,
  hashPassword: string,
): Promise<boolean> => {
  return bcrypt.compare(password, hashPassword);
};
