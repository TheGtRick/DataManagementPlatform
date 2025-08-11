import { createContext, useState } from "react";
// Create a new context for user-related data
export const UserContext = createContext();
// Define a context provider component to wrap the app
export function UserProvider({ children }) {
  // Store user data in state, shared across components
  const [user, setUser] = useState({
    username: "",
    firstName: "",
    lastName: "",
    email: "",
    profilePic: null,
  });
  // Provide both the user object and the method to update it
  return (
    <UserContext.Provider value={{ user, setUser }}>
      {children}
    </UserContext.Provider>
  );
}
