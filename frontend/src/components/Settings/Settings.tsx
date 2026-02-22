import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import "./Settings.css";
import toast from "react-hot-toast";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
const API_BASE = import.meta.env.VITE_API_BASE_URL;



export default function Settings() {
    const [email, setEmail] = useState("");
    const [username, setUsername] = useState("");
    const [location, setLocation] = useState("");
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const { token, refreshUser } = useAuth();
    //  Get user info on page load
    useEffect(() => {
        const fetchUser = async () => {
            try {
                const response = await fetch(`${API_BASE}/api/auth/getuser`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "auth-token": token || "",
                    },
                });

                const data = await response.json();
                // console.log(data.name)

                if (response.ok) {
                    setEmail(data.email);
                    setUsername(data.name || "");
                    setLocation(data.location || "");
                }
            } catch {
                toast.error("Failed to load user data");
            }
        };

        fetchUser();
    }, []);

    // 
    // Update Profile
    // 
    const handleProfileUpdate = async () => {

        try {
            const response = await fetch(`${API_BASE}/api/auth/updateuser`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "auth-token": token || "",
                },
                body: JSON.stringify({ name: username, location }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.error || "Profile update failed");
                return;
            }
            await refreshUser();
            toast.success(data.message || "Profile updated successfully");
            //   alert(data.message || "Profile updated successfully");
        } catch {
            toast.error("Server error");
        }
    };

    // 
    // Change Password
    // 
    const handlePasswordChange = async () => {
        if (newPassword.length < 5) {
            toast.error("New password must be at least 5 characters long");
            return;
        }

        if (newPassword !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        try {
            const response = await fetch(`${API_BASE}/api/auth/change-password`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "auth-token": token || "",
                },
                body: JSON.stringify({ oldPassword, newPassword }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.error || "Password change failed");
                return;
            }

            toast.success(data.message || "Password updated successfully");

            // Clear fields after success
            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");

        } catch {
            toast.error("Server error");
        }
    };

    // 
    // Delete Account
    // 
    const handleDeleteClick = () => {
        setShowDeleteModal(true);
    };
    const handleDeleteConfirm = async () => {
        setShowDeleteModal(false);

        const toastId = toast.loading("Deleting account...");
        try {
            const response = await fetch(`${API_BASE}/api/auth/deleteuser`, {
                method: "DELETE",
                headers: {
                    "auth-token": token || "",
                },
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.error || "Delete failed");
                return;
            }

            toast.success(data.message || "Account deleted", { id: toastId });

            // Optional: logout user here
            localStorage.removeItem("auth-token");
            window.location.href = "/login";

        } catch {
            toast.error("Server error");
        }
    };
    return (
        <div className="settings-container">
            <div className="settings-card">
                <h2 className="settings-title">Account Settings</h2>

                {/* Profile Section */}
                <div className="settings-section">
                    <h3>Profile</h3>

                    <label>Email</label>
                    <input value={email} disabled className="input disabled" />

                    <label>Username</label>
                    <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Username"
                        className="input"
                    />

                    <label>Location</label>
                    <input
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="Location"
                        className="input"
                    />

                    <button onClick={handleProfileUpdate} className="primary-btn">
                        Update Profile
                    </button>
                </div>

                <hr className="divider" />

                {/* Password Section */}
                <div className="settings-section">
                    <h3>Change Password</h3>

                    <input
                        type="password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        placeholder="Old Password"
                        className="input"
                    />

                    <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New Password"
                        className="input"
                    />

                    <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm New Password"
                        className="input"
                    />

                    <button onClick={handlePasswordChange} className="primary-btn">
                        Change Password
                    </button>
                </div>

                <hr className="divider" />

                {/* Delete Account of the user(here we can simply delete account by a single click) */}
                <div className="settings-section danger">
                    <h3>Delete Account</h3>

                    {/* <button onClick={handleDelete} className="danger-btn">
          Delete Account
        </button> */}
                    <button className="danger-btn"
                        // style={{ color: "red" }}
                        onClick={handleDeleteClick}
                    >
                        Delete Account
                    </button>
                    <ConfirmModal
                        isOpen={showDeleteModal}
                        onClose={() => setShowDeleteModal(false)}
                        onConfirm={handleDeleteConfirm}
                        title="Delete Account"
                        message="Are you sure? This action cannot be undone."
                    />
                </div>
            </div>
        </div>
    );

}
// return (
//   <div>
//     <h2>Settings</h2>

//     {/* Email (readonly) */}
//     <input value={email} disabled />

//     {/* Username */}
//     <input
//       value={username}
//       onChange={(e) => setUsername(e.target.value)}
//       placeholder="Username"
//     />

//     {/* Location */}
//     <input
//       value={location}
//       onChange={(e) => setLocation(e.target.value)}
//       placeholder="Location"
//     />

//     <button onClick={handleProfileUpdate}>
//       Update Profile
//     </button>

//     <hr />

//     {/* Password Change */}
//     <input
//       type="password"
//       value={oldPassword}
//       onChange={(e) => setOldPassword(e.target.value)}
//       placeholder="Old Password"
//     />

//     <input
//       type="password"
//       value={newPassword}
//       onChange={(e) => setNewPassword(e.target.value)}
//       placeholder="New Password"
//     />

//     <input
//       type="password"
//       value={confirmPassword}
//       onChange={(e) => setConfirmPassword(e.target.value)}
//       placeholder="Confirm New Password"
//     />

//     <button onClick={handlePasswordChange}>
//       Change Password
//     </button>

//     <hr />

//     <button style={{ color: "red" }} onClick={handleDelete}>
//       Delete Account
//     </button>
//   </div>
// );