import { useState } from "react";
import { useAuth } from "../context/AuthContext";

function Profile() {
  const { user, token, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:5000/api/auth/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ name })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Profile update failed.");
        return;
      }

      updateUser(data.user);
      setMessage("Profile updated successfully!");
    } catch (error) {
      setMessage("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="empty-message">
        Please login to view your profile.
      </div>
    );
  }

  return (
    <div className="profile-page">
      <h1>My Profile</h1>

      <div className="profile-card">
        <form onSubmit={handleUpdate}>
          <label>Full Name</label>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label>Email Address</label>

          <input
            type="email"
            value={user.email}
            disabled
          />

          <label>Account Role</label>

          <input
            type="text"
            value={user.role}
            disabled
          />

          {message && <p className="form-message">{message}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Updating..." : "Update Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Profile;