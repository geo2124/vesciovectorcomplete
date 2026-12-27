export type UserAccount = {
  id: string;
  name: string;
  email: string;
  role: string;
  branch: string;
  branchScope?: "All branches" | "Assigned branch only" | undefined;
  method: "Google" | "Password";
  active: boolean;
  username?: string | undefined;
  password?: string | undefined;
  authUid?: string | undefined;
  joinedDate?: string | undefined;
  createdAt?: string | undefined;
};

export const seedUsers: UserAccount[] = [];
