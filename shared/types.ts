export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string;
}

// What the browser sends to POST /api/signup
export interface SignupBody {
  name: string;
  email: string;
  dept: string;
  password: string;
}

// What the browser sends to POST /api/login
export interface LoginBody {
  email: string;
  password: string;
}

export interface DeleteAccountBody {
  email: string;
  password: string;
}

export interface EditProfileBody {
  currentEmail: string;
  password: string;
  name: string;
  email: string;
  dept: string;
}

// Every reply from our API has a message, and sometimes a user
export interface ApiResponse {
  message: string;
  user?: PublicUser; // "?" means this field is optional
}
