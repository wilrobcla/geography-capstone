import { useEffect, useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { useAuth } from "./auth/AuthContext";
import "./App.css";
import ProfileMenu from './ProfileMenu.jsx';

function Profile() {
    const { user, loading, isRegistered } = useAuth();

    const trophies = [
        {
            name: "Test 1",
            description: "Condition 1",
            unlocked: true
        },
        {
            name: "Test 2",
            description: "Condition 2",
            unlocked: false
        },
        {
            name: "Test 3",
            description: "Condition 3",
            unlocked: true
        },
        {
            name: "Test 4",
            description: "Condition 4",
            unlocked: false
        },
        {
            name: "Test 5",
            description: "Condition 5",
            unlocked: true
        },
        {
            name: "TEst 6",
            description: "Condtion 6",
            unlocked: false
        },
        {
            name: "Test 7",
            description: "Condtion 7",
            unlocked: false
        },
        {
            name: "Test 8",
            description: "Condtion 8",
            unlocked: false
        },
        {
            name: "Test 9",
            description: "Condtion 9",
            unlocked: false
        },
        {
            name: "Test 10",
            description: "Condtion 10",
            unlocked: false
        },
        {
            name: "Test 11",
            description: "Condtion 10",
            unlocked: false
        },
        {
            name: "Test 12",
            description: "Condtion 12",
            unlocked: false
        },
    ];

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
            <div className="profile">
                <img
                    className="profile-avatar"
                    src={user?.avatarUrl || "/images/avatar.png"}
                    alt="Profile avatar"
                    onError={event => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/images/avatar.png";
                    }}
                />

                <div className="username">
                    <h1>{user.username}</h1>
                </div>
            </div>

            <section className="profile-stats">
                <div>Mastered: <strong>0</strong></div>
                <div>Studying: <strong>0</strong></div>
                <div>Due: <strong>0</strong></div>
                <div>Unstudied: <strong>0</strong></div>
            </section>

            <section className="trophies">
                <h2>Trophies</h2>

                    <div className="trophy-grid">
                        {trophies.map(trophy => (
                            <div
                                key={trophy.name}
                                tabIndex={0}
                                className={`trophy-item ${
                                    trophy.unlocked
                                        ? "unlocked"
                                        : "locked"
                                }`}
                                aria-label={`${trophy.name}. ${
                                    trophy.description
                                } ${
                                    trophy.unlocked
                                        ? "Unlocked"
                                        : "Locked"
                                }`}
                            >
                                <img
                                src="/images/trophy.png"
                                    alt=""
                                />
                                    <div className="trophy-tooltip">
                                    <strong>{trophy.name}</strong>

                                    <p>{trophy.description}</p>

                                    <small>
                                        {trophy.unlocked
                                            ? "Unlocked"
                                            : "Locked"}
                                    </small>
                                    </div>                                
                            </div>
                        ))}
                    </div>                
            </section>
        </main>
    </div>
    );
}

export default Profile;