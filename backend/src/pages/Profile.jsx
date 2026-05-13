import { useEffect, useState } from "react";
import { getProfile } from "../services/profileService";

export default function Profile() {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    getProfile().then(setProfile);
  }, []);

  if (!profile) return <p>Loading...</p>;

  return (
    <div>
      <h2>{profile.username}</h2>
      <p>{profile.email}</p>
    </div>
  );
}