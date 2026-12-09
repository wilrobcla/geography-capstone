import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import './App.css'
import ProfileMenu from './ProfileMenu.jsx';

function Register() {
    const { signUp } = useAuth();
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setSubmitting(true);

        try {
            await signUp(username, email, password);
            navigate("/");
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
    <div className="app">
      <header>
        <div className="header-title">
            <h1>
            <Link to="/" className="title-link">GeoFill</Link>
            </h1>
            <p>Fill the Map. Learn the World.</p>
        </div>
        
        <ProfileMenu />
      </header>
        <main>
            <h1>Register</h1>

            <form onSubmit={handleSubmit}>
                <div>
                    <label>
                        <h2>Username</h2>
                        <input
                            type="text"
                            value={username}
                            onChange={event => setUsername(event.target.value)}
                            minLength={3}
                            maxLength={20}
                            autoComplete="username"
                            required
                        />
                    </label>
                </div>

                <div>
                    <label>
                        <h2>Email</h2>
                        <input
                            type="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                            autoComplete="email"
                            required
                        />
                    </label>
                </div>

                <div>
                    <label>
                        <h2>Password</h2>
                        <input
                            type="password"
                            value={password}
                            onChange={event => setPassword(event.target.value)}
                            minLength={8}
                            autoComplete="new-password"
                            required
                        />
                    </label>
                </div>

                <div>
                    <label>
                        <h2>Confirm Passwrod</h2>
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={event => setConfirmPassword(event.target.value)}
                            autoComplete="new-password"
                            required
                        />
                    </label>
                </div>

                {error && <p role="alert">{error}</p>}

                <button type="submit" disabled={submitting}>
                    {submitting ? "Creating account..." : "Register"}
                </button>
            </form>

            <p>Already have an account?</p>
                <div>
                    <Link to="/login">Login</Link>
                </div>
        </main>
    </div>
    );
}

export default Register;