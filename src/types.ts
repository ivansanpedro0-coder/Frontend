
export type User = {
  id: string; // UUID from the database
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string | null;
  date?: string | null;
  role: "admin" | "user";
};

export interface UserForm {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  password: string;
  date: string;
  role: "admin" | "user";
}
