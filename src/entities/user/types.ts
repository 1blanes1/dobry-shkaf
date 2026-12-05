
export type UserGender = 'female' | 'male' | '';

export interface UserProfile {
  id: string;
  vkId: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  gender: UserGender;
  phone: string;
  email: string;
  avatar: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfileSeed {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  avatar: string | null;
}

export type UpdateUserProfileDto = Pick<
  UserProfile,
  | 'firstName'
  | 'lastName'
  | 'birthDate'
  | 'gender'
  | 'phone'
  | 'email'
>;
