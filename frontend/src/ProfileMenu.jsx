import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";

function ProfileMenu() {
    const [isOpen, setIsOpen] = useState(false);
    const { user, loading, isRegistered, signOut } = useAuth();

   async function handleLogout() {
        try {
            await signOut();
            setIsOpen(false);
        } catch (error) {
            console.error("Logout failed:", error);
        }
    }

    if (loading) return null;
    

    return (
        <div className="profile-menu">
            <button
                className="profile-button"
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Account menu"
                aria-expanded={isOpen}
            >
                <img
                    src={user?.avatarUrl || "/images/avatar.png"}
                    alt="Profile avatar"
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/images/avatar.png";
                    }}
                />
            </button>

            {/* Dropdown menu */}
            {isOpen && (
                <div className="dropdown-menu">
                    {isRegistered ? (
                        <>
                            <p1>{user.username}</p1>
                            <Link to="/profile" onClick={() => setIsOpen(false)}>
                                Profile
                            </Link>
                            <Link to="/settings" onClick={() => setIsOpen(false)}>
                                Settings
                            </Link>
                            <button onClick={handleLogout}>Log out</button>
                        </>
                    ) : (
                         <>
                            <Link to="/login" onClick={() => setIsOpen(false)}>
                                Login
                            </Link>
                            <Link to="/register" onClick={() => setIsOpen(false)}>
                                Create account
                            </Link>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}

export default ProfileMenu;