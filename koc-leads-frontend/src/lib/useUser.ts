import { useQuery } from "@tanstack/react-query";
import { getMe } from "../api/auth";

export const USER_KEY = ["me"];

/** Who is logged in. user is null when nobody is, and undefined while checking. */
export function useUser() {
  const { data: user, error } = useQuery({
    queryKey: USER_KEY,
    queryFn: getMe,
    staleTime: Infinity,
    refetchInterval: false,
  });
  return { user, error };
}
