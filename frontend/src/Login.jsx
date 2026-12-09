import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import './App.css'
import ProfileMenu from './ProfileMenu.jsx';

function Login() {
    const { signIn } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            await signIn(email, password);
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
            <h1>Login</h1>

            <form onSubmit={handleSubmit}>
                <div>
                    <label>
                        <h2>Email</h2>
                        <input
                            type="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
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
                            required
                        />
                    </label>
                </div>


                {error && <p role="alert">{error}</p>}

                <button type="submit" disabled={submitting}>
                    {submitting ? "Logging in..." : "Login"}
                </button>
            </form>

            <p>Don't have an account?</p> 
            <div>
                <Link to="/register">Register</Link>
            </div>
        </main>
    </div>
    );
}

export default Login;