import bcrypt from "bcryptjs";
import prisma from "../config/prisma.js";
import { HttpError, isUniqueViolation } from "../utils/errors.js";
import { invalidateUser } from "./cache.service.js";

const SALT_ROUNDS = 10;

// Compared against when the email is unknown, so that response times do not
// reveal which emails have an account.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
};

export const registerUser = async ({ name, email, password }) => {
  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (existingUser) {
    throw new Error("Email is already registered.");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    return await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },
      select: publicUserSelect,
    });
  } catch (error) {
    // Two simultaneous sign-ups can both pass the check above.
    if (isUniqueViolation(error)) {
      throw new Error("Email is already registered.");
    }

    throw error;
  }
};

export const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  const validPassword = await bcrypt.compare(
    password,
    user?.password ?? DUMMY_HASH,
  );

  if (!user || !validPassword) {
    throw new Error("Invalid email or password.");
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    },
    tokenVersion: user.tokenVersion,
  };
};

export const updateProfile = async ({ userId, name }) => {
  const user = await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      name,
    },
    select: publicUserSelect,
  });

  await invalidateUser(userId);

  return user;
};

export const changePassword = async ({
  userId,
  currentPassword,
  newPassword,
}) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      password: true,
    },
  });

  if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
    throw new HttpError(400, "Current password is incorrect");
  }

  const { tokenVersion } = await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      password: await bcrypt.hash(newPassword, SALT_ROUNDS),
      // Signs out every session that was opened with the old password.
      tokenVersion: { increment: 1 },
    },
    select: {
      tokenVersion: true,
    },
  });

  return tokenVersion;
};
