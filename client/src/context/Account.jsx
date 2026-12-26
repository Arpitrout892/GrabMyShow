import { API_URL } from "../constants/api";
import { useAuth, useUser, SignInButton } from "@clerk/react";
import { useCallback, useEffect, useState } from "react";
import { AccountContext, useAccount } from "../hooks/useAccount";

export function AccountProvider({ children }) {
  const { userId, isLoaded } = useAuth();
  if (!isLoaded) return null;
  return <Session key={userId || "guest"} id={userId}>{children}</Session>;
}

function Session({ id, children }) {
  const { getToken } = useAuth();
  const { user } = useUser();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);

  const request = useCallback(async (path, method = "GET", body) => {
    const token = await getToken();
    if (!token) throw new Error("Sign in to continue.");
    const response = await fetch(API_URL + "/users" + path, {
      method, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed.");
    return data;
  }, [getToken]);

  const metadata = JSON.stringify({
    firstName: user?.firstName, lastName: user?.lastName, imageUrl: user?.imageUrl,
    email: user?.primaryEmailAddress?.emailAddress,
    authProviders: [
      ...(user?.passwordEnabled ? ["password"] : []),
      ...(user?.externalAccounts || []).map(account => account.provider),
    ],
  });

  useEffect(() => {
    if (!id || user?.id !== id) return;
    let active = true;
    request("/me", "PUT", JSON.parse(metadata)).then(data => {
      if (active) { setProfile(data); setError(""); }
    }).catch(() => {
      if (active) setError("Could not sync your account.");
    });
    return () => { active = false; };
  }, [id, user?.id, metadata, request, retry]);

  async function toggle(movie) {
    const movieId = movie.movieId ?? movie.id;
    const saved = profile.wishlist.some(item => item.movieId === movieId);
    setBusy(true);
    try {
      const wishlist = await request("/wishlist/" + movieId, saved ? "DELETE" : "PUT",
        saved ? undefined : { title: movie.title, poster: movie.poster_path });
      setProfile(previous => ({ ...previous, wishlist }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AccountContext.Provider value={{ id, profile, request, toggle, busy, error }}>
      {error && <div className="account-alert" role="alert">{error} <button onClick={() => setRetry(n => n + 1)}>Retry</button></div>}
      {children}
    </AccountContext.Provider>
  );
}

export function WishlistButton({ movie }) {
  const { id, profile, toggle, busy } = useAccount();
  const [failed, setFailed] = useState(false);
  if (!id) return <SignInButton mode="modal"><button>♡ Add to wishlist</button></SignInButton>;
  const saved = profile?.wishlist.some(item => item.movieId === (movie.movieId ?? movie.id));
  return (
    <button disabled={busy || !profile} aria-pressed={!!saved} onClick={async () => {
      setFailed(false);
      try { await toggle(movie); } catch { setFailed(true); }
    }}>
      {failed ? "Retry update" : saved ? "♥ Remove from wishlist" : "♡ Add to wishlist"}
    </button>
  );
}
